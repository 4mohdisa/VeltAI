// PHASE4_ROWS.md row 31: a scan confirm the server saved, whose reply was lost, is
// replayed. The server finds the row already confirmed, writes nothing and answers
// with the body it was sent (backend/internal/scan), so an edit made in between is
// patched on. Real store and queue; fetch is mocked.
import { useToastStore } from '@/components/display/toastStore';
import type { FoodLog, ScanConfirmInput } from '@/lib/api';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { editFoodItem, logMeal } from '@/lib/data/mutations';
import { saveScannedItem } from '@/lib/data/scan';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests, __resetMemoryForTests, flush, pendingCount } from '@/lib/offline/queue';
import { answerOnce, installFoodServer, type FoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const DAY = '2026-11-30';
const ID = '11111111-1111-4111-8111-111111111111';
const PASTA = { name: 'Pasta', quantityG: 100, calories: 200, protein: 10, carbs: 30, fat: 4 };
const EDIT = { name: 'Big pasta', calories: 300 };
const EDITED = { food_name: 'Big pasta', calories: 300, meal_type: 'Dinner' };

let server: FoodServer;
let confirms: ScanConfirmInput[];
const settle = () => new Promise((r) => setImmediate(r));
const items = () => (useFoodStore.getState().byDate[DAY] ?? []).flatMap((m) => m.items);

/** What the server does with the next request, a confirm. */
const onConfirm = (answer: (body: ScanConfirmInput) => unknown) =>
  (globalThis.fetch as unknown as jest.Mock).mockImplementationOnce(async (url: string, init: RequestInit) => {
    expect(new URL(url).pathname).toBe('/api/scan/confirm');
    const body = JSON.parse(String(init.body)) as ScanConfirmInput;
    confirms.push(body);
    return { ok: true, status: 201, json: async () => ({ data: answer(body), error: null }) };
  });

async function saveScan(): Promise<string> {
  const id = logMeal('Lunch', PASTA, 'photo', true, DAY);
  useFoodStore.getState().updateScannedItem(id, { status: 'ready', scanSessionId: 's1', estimatedWeightG: 100 });
  saveScannedItem(id);
  await settle();
  return id;
}

/** Save a scan whose reply is lost, then edit it. */
async function saveThenEdit() {
  onConfirm((body) => {
    server.rows = [{ ...(body as unknown as FoodLog), id: ID, created_at: `${DAY}T02:00:00Z`, version: '1' }];
    throw new TypeError('Network request failed');
  });
  const id = await saveScan();
  editFoodItem(id, EDIT, 'Dinner');
  await settle();
  expect(pendingCount()).toBe(1);
  expect(server.rows[0]).toMatchObject({ food_name: 'Pasta', calories: 200 });
}

/** The queue sends the confirm again. */
async function replay({ version }: { version?: string } = { version: server.rows[0]?.version }) {
  onConfirm((body) => ({ ...body, id: ID, version }));
  await flush();
  await settle();
}

beforeEach(async () => {
  await __resetForTests();
  useFoodStore.getState().reset();
  useToastStore.getState().dismiss();
  confirms = [];
  server = installFoodServer();
});

test.each([
  ['in the same session', false],
  ['after a restart', true],
])('the edit is patched on with the version the replay answered with: %s', async (_case, restarts) => {
  await saveThenEdit();
  if (restarts) {
    __resetMemoryForTests();
    useFoodStore.getState().reset();
    answerOnce(400); // the refresh fails, so only the queued row shows
    await hydrateFoodLog(DAY).catch(() => undefined);
  }
  await replay();

  expect(confirms[1]).toMatchObject(EDITED);
  expect(server.patches).toEqual([{ ...EDITED, version: '1' }]);
  expect(server.rows[0]).toMatchObject({ ...EDITED, protein: 10 });
  expect(pendingCount()).toBe(0);
  expect(items()).toEqual([expect.objectContaining({ id: ID, ...EDIT })]);

  await flush();
  expect(server.patches).toHaveLength(1);
});

test('only the edited fields are written over a change made elsewhere', async () => {
  await saveThenEdit();
  Object.assign(server.rows[0], { protein: 20, version: '2' });
  await replay();
  expect(server.patches).toEqual([{ ...EDITED, version: '2' }]);
  expect(server.rows[0]).toMatchObject({ ...EDITED, protein: 20 });
});

test('an answer without a version (an older backend) sends the edit without one', async () => {
  await saveThenEdit();
  await replay({});
  expect(server.patches).toEqual([EDITED]);
  expect(server.rows[0]).toMatchObject(EDITED);
});

test('a food deleted on the server before the patch is dropped, with a message', async () => {
  await saveThenEdit();
  server.rows = [];
  await replay({ version: '1' });
  expect(items()).toEqual([]);
  expect(useToastStore.getState().current).toMatchObject({ message: en.food.noLongerInLogMessage });
});

test('a replay that was never edited patches nothing', async () => {
  onConfirm(() => {
    throw new TypeError('Network request failed');
  });
  await saveScan();
  await replay({ version: '1' });
  expect(server.patches).toEqual([]);
  expect(pendingCount()).toBe(0);
});

test.each([429, 500, 503])('a %i to the patch keeps the edit queued, and the next replay sends it', async (status) => {
  await saveThenEdit();
  onConfirm((body) => ({ ...body, id: ID, version: '1' }));
  answerOnce(status);
  await flush();
  await settle();
  expect(pendingCount()).toBe(1);
  expect(items()).toEqual([expect.objectContaining({ id: ID, ...EDIT })]);

  await flush();
  await settle();
  expect(server.rows[0]).toMatchObject(EDITED);
  expect(pendingCount()).toBe(0);
});
