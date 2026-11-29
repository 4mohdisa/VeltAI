// PHASE4_ROWS.md row 31: a weight or name change made on a scan review card is still
// on the wire when the scan is saved. The confirm carries the same values, so the
// change's late answer, whichever way the server ordered the two, neither puts back
// an older version nor shows an error. Real store, API client and queue; fetch is
// mocked (foodServerMock.ts).
import { useToastStore } from '@/components/display/toastStore';
import type { FoodLogPatch } from '@/lib/api';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { editFoodItem } from '@/lib/data/mutations';
import { saveScannedItem } from '@/lib/data/scan';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests, flush, pendingCount } from '@/lib/offline/queue';
import { installFoodServer, type FoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const DAY = '2026-11-30';

type Answer = { status: number; data?: unknown };
type Pending = { patch: FoodLogPatch; answer: (a: Answer) => Promise<void>; lose: () => Promise<void> };

let server: FoodServer;
/** A new food each test: the app remembers a saved one for the whole session. */
let ID: string;
let tests = 0;
const settle = () => new Promise((r) => setImmediate(r));
const items = () => (useFoodStore.getState().byDate[DAY] ?? []).flatMap((m) => m.items);
const held = () => useFoodStore.getState().heldEdits[ID];
const toast = () => useToastStore.getState().current;

const onFetch = (handle: (init: RequestInit) => Promise<unknown>) =>
  (globalThis.fetch as unknown as jest.Mock).mockImplementationOnce((_url: string, init: RequestInit) => handle(init));
const response = ({ status, data = null }: Answer) => ({
  ok: status < 400,
  status,
  json: async () => ({ data, error: status < 400 ? null : 'failed' }),
});

/** Make a change on the card and leave its PATCH unanswered. */
function change(edit: () => void): Pending {
  const pending = {} as Pending;
  onFetch((init) => {
    pending.patch = JSON.parse(String(init.body)) as FoodLogPatch;
    return new Promise((resolve, reject) => {
      pending.answer = async (a) => {
        resolve(response(a));
        await settle();
      };
      pending.lose = async () => {
        reject(new TypeError('Network request failed'));
        await settle();
      };
    });
  });
  edit();
  return pending;
}
const changeWeight = () => change(() => editFoodItem(ID, { quantityG: 150 }));
const rename = () => change(() => editFoodItem(ID, { name: 'Big pasta' }));

/** Save the scan; the server answers with the row's new version. */
async function save() {
  const { quantityG, name } = items()[0];
  onFetch(async (init) => {
    expect(JSON.parse(String(init.body))).toMatchObject({ scan_session_id: 's1', quantity: quantityG, food_name: name });
    Object.assign(server.rows[0], { quantity: quantityG, food_name: name, version: '3' });
    return response({ status: 201, data: { id: ID, version: '3' } });
  });
  saveScannedItem(ID);
  await settle();
}

/** The next edit of the saved food. */
async function editAgain() {
  editFoodItem(ID, { calories: 320 });
  await settle();
}

beforeEach(async () => {
  await __resetForTests();
  useFoodStore.getState().reset();
  useToastStore.getState().dismiss();
  ID = `11111111-1111-4111-8111-${String(++tests).padStart(12, '0')}`;
  server = installFoodServer();
  server.rows = [
    {
      id: ID,
      user_id: 'u1',
      date: DAY,
      meal_type: 'Lunch',
      food_name: 'Pasta',
      brand: null,
      barcode: null,
      quantity: 100,
      unit: 'g',
      calories: 200,
      protein: 10,
      carbs: 30,
      fat: 4,
      fibre: 0,
      source: 'scan',
      created_at: `${DAY}T02:00:00Z`,
      version: '1',
    },
  ];
  await hydrateFoodLog(DAY);
  useFoodStore.getState().updateScannedItem(ID, { status: 'ready', scanSessionId: 's1', estimatedWeightG: 100 });
});

describe.each([
  ['weight', changeWeight],
  ['name', rename],
])('a late %s answer after the save', (_label, makeChange) => {
  test.each<[string, Answer]>([
    ['the server wrote it before the confirm', { status: 200, data: { id: ID, version: '2' } }],
    ['the server met it after the confirm', { status: 409 }],
  ])('shows no error and leaves the version the save answered with: %s', async (_case, answer) => {
    const late = makeChange();
    expect(late.patch.version).toBe('1');
    await save();
    await late.answer(answer);

    expect(items()).toEqual([expect.objectContaining({ status: 'confirmed', version: '3' })]);
    expect(toast()).toBeNull();
    expect(held()).toBeUndefined();

    await editAgain();
    expect(server.patches).toEqual([{ calories: 320, version: '3' }]);
    expect(server.rows[0]).toMatchObject({ calories: 320 });
    expect(toast()).toBeNull();
  });
});

test('an answer between the save and its own answer leaves the save to bring the version', async () => {
  const late = changeWeight();
  let confirm = () => {};
  onFetch(() => new Promise((resolve) => (confirm = () => resolve(response({ status: 201, data: { id: ID, version: '3' } })))));
  saveScannedItem(ID);
  await late.answer({ status: 200, data: { id: ID, version: '2' } });
  expect(items()[0].version).toBeUndefined();
  Object.assign(server.rows[0], { version: '3' });
  confirm();
  await settle();
  await editAgain();
  expect(server.patches).toEqual([{ calories: 320, version: '3' }]);
});

test('a second change waiting for the first is not sent after the save, which carries it', async () => {
  const late = changeWeight();
  editFoodItem(ID, { quantityG: 180 });
  await save();
  await late.answer({ status: 200, data: { id: ID, version: '2' } });
  expect(server.patches).toEqual([]);
  expect(server.rows[0]).toMatchObject({ quantity: 180 });
});

test('an edit made after the save is not held up by the late answer', async () => {
  const late = changeWeight();
  await save();
  await editAgain();
  await late.answer({ status: 409 });
  expect(server.patches).toEqual([{ calories: 320, version: '3' }]);
  expect(server.rows[0]).toMatchObject({ calories: 320 });
  expect(toast()).toBeNull();
});

test('the late answer does not let a second edit overtake one still on the wire', async () => {
  const late = changeWeight();
  await save();
  const first = change(() => editFoodItem(ID, { calories: 320 }));
  await settle();
  await late.answer({ status: 409 });
  editFoodItem(ID, { name: 'Big pasta' });
  await settle();
  expect(server.patches).toEqual([]);

  Object.assign(server.rows[0], { calories: 320, version: '4' });
  await first.answer({ status: 200, data: { id: ID, version: '4' } });
  expect(server.patches).toEqual([{ calories: 320, food_name: 'Big pasta', version: '4' }]);
  expect(toast()).toBeNull();
});

test('a change answered before the save is sent once, with the version the card was read with', async () => {
  editFoodItem(ID, { quantityG: 150 });
  await settle();
  expect(items()[0].version).toBe('1+');
  await save();
  await editAgain();
  expect(server.patches).toEqual([
    { quantity: 150, version: '1' },
    { calories: 320, version: '3' },
  ]);
  expect(toast()).toBeNull();
});

test('a real conflict on a card not yet saved still shows the error and keeps the edit', async () => {
  Object.assign(server.rows[0], { protein: 20, version: '2' });
  editFoodItem(ID, { name: 'Big pasta' });
  await settle();
  expect(toast()).toMatchObject({ message: en.preferences.food.saveFailed, tone: 'error' });
  expect(held()).toEqual({ food_name: 'Big pasta' });
  expect(items()[0]).toMatchObject({ name: 'Big pasta' });
});

test('a real conflict on an edit made after the save still shows the error and keeps the edit', async () => {
  const late = changeWeight();
  await save();
  Object.assign(server.rows[0], { protein: 20, version: '4' });
  await editAgain();
  await late.answer({ status: 200, data: { id: ID, version: '2' } });
  expect(server.rows[0]).toMatchObject({ protein: 20, calories: 200 });
  expect(toast()).toMatchObject({ message: en.preferences.food.saveFailed, tone: 'error' });
  expect(held()).toEqual({ calories: 320 });
  expect(items()[0]).toMatchObject({ calories: 320, protein: 20 });
});

test('a lost reply to the change shows nothing, as before', async () => {
  const late = changeWeight();
  await save();
  await late.lose();
  expect(toast()).toBeNull();
  expect(items()[0]).toMatchObject({ quantityG: 150, version: '3' });
});

test('a lost reply to the save queues it, as before, and the late answer changes nothing', async () => {
  const late = changeWeight();
  onFetch(() => Promise.reject(new TypeError('Network request failed')));
  saveScannedItem(ID);
  await settle();
  await late.answer({ status: 409 });
  expect(pendingCount()).toBe(1);
  expect(toast()).toBeNull();

  onFetch(async () => response({ status: 201, data: { id: ID, version: '3' } }));
  await flush();
  expect(pendingCount()).toBe(0);
  expect(items()[0]).toMatchObject({ quantityG: 150, version: '3' });
});
