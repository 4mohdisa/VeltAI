// PHASE4_ROWS.md row 25: editing a food that is still in the offline queue changes
// what the queue sends. fetch is mocked as a server that keeps one row per
// Idempotency-Key and answers a replay with the row it already has
// (backend/internal/food); secure-store is the in-memory jest mock.
import type { FoodLogInput } from '@/lib/api';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { editFoodItem, logMeal, saveFoodLog } from '@/lib/data/mutations';
import { saveScannedItem } from '@/lib/data/scan';
import { flush, pendingCount, queuedWrites, __resetForTests, __resetMemoryForTests } from '@/lib/offline/queue';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const DAY = '2026-03-02';
const SERVER_ID = '11111111-1111-4111-8111-111111111111';
const PATH = '/api/food/logs';
const OATS = { name: 'Oats', quantityG: 100, calories: 200, protein: 10, carbs: 30, fat: 4 };
const BODY = { date: DAY, meal_type: 'Lunch', food_name: 'Oats', quantity: 100, unit: 'ml', calories: 200, protein: 10, carbs: 30, fat: 4, source: 'label_scan' };
const EDIT = { name: 'Big oats', quantityG: 150, calories: 300 };
const EDITED = { food_name: 'Big oats', quantity: 150, calories: 300 };

type Call = { method: string; path: string; key?: string; body: Record<string, unknown> };
let mode: 'offline' | 'online' | 'savedThenLost';
let calls: Call[];
let row: (FoodLogInput & { id: string }) | null;
/** Set to hold POST answers back, as a slow save would be. */
let holdPosts: Promise<void> | null;

const settle = () => new Promise((r) => setImmediate(r));
const sent = (method: string) => calls.filter((c) => c.method === method);
const items = () => (useFoodStore.getState().byDate[DAY] ?? []).flatMap((m) => m.items);

beforeEach(async () => {
  mode = 'offline';
  calls = [];
  row = null;
  holdPosts = null;
  await __resetForTests();
  useFoodStore.getState().reset();
  useFoodStore.setState({ byDate: {}, meals: [] });
  useFoodStore.getState().setSelectedDate(DAY);
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async (url: string, init: RequestInit) => {
    const body = init.body ? JSON.parse(String(init.body)) : {};
    if (init.method !== 'GET') {
      calls.push({ method: String(init.method), path: new URL(url).pathname, key: (init.headers as Record<string, string>)['Idempotency-Key'], body });
    }
    if (mode === 'offline') throw new TypeError('Network request failed');
    if (init.method === 'POST') row ??= { fibre: 0, ...body, id: SERVER_ID };
    if (init.method === 'PATCH') row = { ...row, ...body };
    const answer = init.method === 'GET' ? (row ? [{ ...row, created_at: `${DAY}T02:00:00Z` }] : []) : { ...row };
    if (mode === 'savedThenLost') throw new TypeError('Network request failed');
    if (init.method === 'POST') await holdPosts;
    return { ok: true, status: 200, json: async () => ({ data: answer, error: null }) };
  });
});
afterEach(() => jest.restoreAllMocks());

const restart = () => {
  __resetMemoryForTests();
  useFoodStore.setState({ byDate: {}, meals: [] });
};
const refresh = () => hydrateFoodLog(DAY).catch(() => undefined);

describe.each([
  ['a quick add or label scan', () => saveFoodLog('Lunch', OATS, BODY)],
  ['a Food tab log', async () => logMeal('Lunch', OATS)],
])('editing %s that is still queued', (_name, log) => {
  const logAndEdit = async () => {
    await log();
    await settle();
    editFoodItem(items()[0].id, EDIT, 'Dinner');
    await settle();
  };

  test('replaces its queued payload under the same key and sends nothing yet', async () => {
    await log();
    await settle();
    const [before] = queuedWrites(PATH);
    const key = before.idempotencyKey;
    const unit = (before.body as FoodLogInput).unit;
    editFoodItem(items()[0].id, EDIT, 'Dinner');
    await settle();

    expect(queuedWrites(PATH)).toHaveLength(1);
    expect(queuedWrites(PATH)[0]).toMatchObject({ idempotencyKey: key, body: { ...EDITED, meal_type: 'Dinner', protein: 10, unit, date: DAY } });
    expect(sent('POST')).toHaveLength(1);
    expect(sent('PATCH')).toHaveLength(0);
  });

  test('shows the edited values after a refresh and after a restart', async () => {
    await logAndEdit();
    await refresh();
    expect(items()).toEqual([expect.objectContaining({ ...EDIT, protein: 10 })]);
    restart();
    await refresh();
    expect(items()).toEqual([expect.objectContaining({ ...EDIT, protein: 10 })]);
    expect(useFoodStore.getState().byDate[DAY].map((m) => [m.slot, m.calories])).toEqual([['Dinner', 300]]);
  }, 15_000);

  test.each([['without', false], ['with', true]])('sends the edited values once %s a restart in between', async (_label, restarts) => {
    await logAndEdit();
    if (restarts) restart();
    calls = [];
    mode = 'online';
    await refresh();
    await flush();
    await flush();
    await settle();

    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ method: 'POST', path: PATH, body: { ...EDITED, meal_type: 'Dinner' } });
    expect(row).toMatchObject(EDITED);
    await refresh();
    expect(items()).toEqual([expect.objectContaining({ id: SERVER_ID, ...EDIT })]);
  });
});

test('two edits keep both, and a row rebuilt after a restart can be edited too', async () => {
  await saveFoodLog('Lunch', OATS, BODY);
  editFoodItem(items()[0].id, { calories: 250 });
  await settle();
  restart();
  await refresh();
  editFoodItem(items()[0].id, { name: 'Big oats' });
  await settle();
  restart();
  mode = 'online';
  await flush();
  expect(row).toMatchObject({ food_name: 'Big oats', calories: 250, quantity: 100 });
}, 15_000);

test('an edit made while the first save is still in the air reaches the queue when that save fails', async () => {
  let release = () => {};
  holdPosts = new Promise((_resolve, reject) => (release = () => reject(new TypeError('Network request failed'))));
  mode = 'online';
  logMeal('Lunch', OATS);
  await settle();
  editFoodItem(items()[0].id, EDIT);
  release();
  await settle();
  expect(queuedWrites(PATH)[0].body).toMatchObject(EDITED);
});

test('an edit made while the queued write is being sent is patched onto the row it made', async () => {
  await saveFoodLog('Lunch', OATS, BODY);
  calls = [];
  mode = 'online';
  let release = () => {};
  holdPosts = new Promise((resolve) => (release = resolve));
  const syncing = flush();
  await settle();
  editFoodItem(items()[0].id, EDIT);
  release();
  await syncing;
  await settle();
  expect(sent('POST')).toHaveLength(1);
  expect(sent('PATCH')).toEqual([expect.objectContaining({ path: `${PATH}/${SERVER_ID}`, body: EDITED })]);
  expect(row).toMatchObject(EDITED);
});

test('an edit to a write the server had already stored is patched on, not swallowed by the key', async () => {
  mode = 'savedThenLost';
  await saveFoodLog('Lunch', OATS, BODY);
  editFoodItem(items()[0].id, EDIT);
  await settle();
  calls = [];
  mode = 'online';
  await flush();
  await settle();
  expect(sent('PATCH')).toEqual([expect.objectContaining({ path: `${PATH}/${SERVER_ID}`, body: EDITED })]);
  expect(row).toMatchObject(EDITED);
  expect(pendingCount()).toBe(0);
});

test('a queued scan confirm sends the edited values, then patches them on', async () => {
  const id = useFoodStore.getState().logMeal('Lunch', OATS, 'photo', true, DAY);
  useFoodStore.getState().resolvePending(id, OATS);
  useFoodStore.getState().updateScannedItem(id, { status: 'ready', scanSessionId: 'sess-1', estimatedWeightG: 100 });
  saveScannedItem(id);
  await settle();
  editFoodItem(id, EDIT);
  await settle();
  calls = [];
  mode = 'online';
  await flush();
  await settle();
  expect(calls).toEqual([
    expect.objectContaining({ method: 'POST', path: '/api/scan/confirm', body: expect.objectContaining({ ...EDITED, scan_session_id: 'sess-1' }) }),
    expect.objectContaining({ method: 'PATCH', path: `${PATH}/${SERVER_ID}`, body: EDITED }),
  ]);
});

test('a food that is already synced is still edited with a PATCH, and nothing is queued', async () => {
  mode = 'online';
  await saveFoodLog('Lunch', OATS, BODY);
  calls = [];
  editFoodItem(items()[0].id, EDIT);
  await settle();
  expect(calls).toEqual([expect.objectContaining({ method: 'PATCH', path: `${PATH}/${SERVER_ID}`, body: EDITED })]);
  expect(pendingCount()).toBe(0);
});
