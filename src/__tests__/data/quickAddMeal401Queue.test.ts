// PHASE4_ROWS.md row 25: a quick add whose save meets an expired session (401) is
// queued once and replayed under the same key. Real store and queue; fetch is
// mocked, secure-store is the in-memory jest mock. The screen's own part is in
// render/quickAddRetry.render.test.tsx.
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { useFoodStore } from '@/lib/data/foodStore';
import { saveFoodLog } from '@/lib/data/mutations';
import { __resetForTests, __resetMemoryForTests, flush, pendingCount, queuedWrites } from '@/lib/offline/queue';
import { answerOnce, installFoodServer, type FoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const DAY = '2026-11-30';
const ITEM = { name: 'Quick add', quantityG: 0, calories: 250, protein: 0, carbs: 0, fat: 0 };
const BODY = { date: DAY, meal_type: 'Lunch', food_name: 'Quick add', calories: 250, source: 'quick_add' };
const onExpired = jest.fn();
const quickAdd = () => saveFoodLog('Lunch', ITEM, BODY, { onExpired });

let server: FoodServer;
const items = () => (useFoodStore.getState().byDate[DAY] ?? []).flatMap((m) => m.items);

beforeEach(async () => {
  onExpired.mockClear();
  await __resetForTests();
  useFoodStore.getState().reset();
  server = installFoodServer();
});

test('a 401 queues the meal exactly once, under the key it was sent with', async () => {
  server.mode = 'expired';
  expect(await quickAdd()).toBeNull();
  expect(onExpired).toHaveBeenCalledTimes(1);

  expect(server.posts).toHaveLength(1);
  expect(queuedWrites('/api/food/logs').map((m) => [m.idempotencyKey, m.body])).toEqual([[server.posts[0].key, BODY]]);
  expect(items().map((it) => it.queueKey)).toEqual([server.posts[0].key]);
});

test('the replay posts once with the same key, and not again', async () => {
  server.mode = 'expired';
  await quickAdd();
  await flush();
  expect(pendingCount()).toBe(1);

  server.mode = 'ok';
  server.posts.length = 0;
  const [queued] = queuedWrites('/api/food/logs');
  await flush();
  await flush();
  expect(server.posts).toEqual([{ path: '/api/food/logs', key: queued.idempotencyKey, body: BODY }]);
  expect(server.saved.size).toBe(1);
  expect(pendingCount()).toBe(0);
  expect(items().map((it) => it.id)).toEqual([queued.idempotencyKey]);
});

test('it survives a restart and is replayed under the same key', async () => {
  server.mode = 'expired';
  await quickAdd();
  __resetMemoryForTests();
  server.mode = 'ok';
  await flush();
  expect(server.posts).toHaveLength(2);
  expect(server.posts[1]).toEqual(server.posts[0]);
});

test('sign-out empties it', async () => {
  server.mode = 'expired';
  await quickAdd();
  await resetAllStores();
  expect(pendingCount()).toBe(0);
});

test.each([400, 403, 422])('a %i is still refused: not queued, no row', async (status) => {
  answerOnce(status);
  await expect(quickAdd()).rejects.toMatchObject({ status });
  expect(pendingCount()).toBe(0);
  expect(items()).toEqual([]);
});

test('a 500 keeps its current behaviour: queued as a transient failure', async () => {
  answerOnce(500);
  expect(await quickAdd()).toBeNull();
  expect(onExpired).not.toHaveBeenCalled();
  expect(pendingCount()).toBe(1);
});

test('a 401 on a save that does not ask for it is still refused', async () => {
  server.mode = 'expired';
  await expect(saveFoodLog('Lunch', ITEM, BODY)).rejects.toMatchObject({ status: 401 });
  expect(pendingCount()).toBe(0);
  expect(items()).toEqual([]);
});

test('a save answered after the sign-out is not shown to the next account', async () => {
  let answer: (reply: unknown) => void = () => undefined;
  (globalThis.fetch as unknown as jest.Mock).mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
  const saving = quickAdd();
  await new Promise((r) => setImmediate(r));
  await resetAllStores();
  answer({ ok: true, status: 201, json: async () => ({ data: { id: 'row-1' }, error: null }) });
  expect(await saving).toEqual({ id: 'row-1' });
  expect(items()).toEqual([]);
});
