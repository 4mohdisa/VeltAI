// PHASE4_ROWS.md row 31: a Food tab log (logMeal) whose save meets an expired session
// (a 401 that outlives the token refresh) is queued once and replayed under the same
// key. Real store, API client and queue; fetch is mocked, secure-store is the
// in-memory jest mock.
import { useToastStore } from '@/components/display/toastStore';
import { setTokenRefreshHandler } from '@/lib/api';
import { useFoodStore } from '@/lib/data/foodStore';
import { logMeal } from '@/lib/data/mutations';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests, __resetMemoryForTests, flush, pendingCount, queuedWrites } from '@/lib/offline/queue';
import { answerOnce, installFoodServer, type FoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const DAY = '2026-11-30';
const ITEM = { name: 'Oats', quantityG: 80, calories: 300, protein: 10, carbs: 54, fat: 5 };

let server: FoodServer;
const refresh = jest.fn<Promise<string | null>, []>();
const items = () => (useFoodStore.getState().byDate[DAY] ?? []).flatMap((m) => m.items);
const toast = () => useToastStore.getState().current;
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

async function log() {
  logMeal('Lunch', ITEM, 'manual', false, DAY);
  await settle();
}

beforeEach(async () => {
  await __resetForTests();
  useFoodStore.getState().reset();
  useToastStore.getState().dismiss();
  refresh.mockReset().mockResolvedValue(null);
  setTokenRefreshHandler(refresh);
  server = installFoodServer();
});
afterAll(() => setTokenRefreshHandler(null));

test.each([
  ['the token refresh fails', null, 1],
  ['the refreshed token is refused too', 'fresh', 2],
])('a final 401 queues the log once and asks to sign in: %s', async (_case, token, posts) => {
  refresh.mockResolvedValue(token);
  server.mode = 'expired';
  await log();

  expect(refresh).toHaveBeenCalledTimes(1);
  expect(server.posts).toHaveLength(posts);
  expect(queuedWrites('/api/food/logs').map((m) => [m.idempotencyKey, m.body])).toEqual([
    [server.posts[0].key, server.posts[0].body],
  ]);
  expect(items().map((it) => it.queueKey)).toEqual([server.posts[0].key]);
  expect(toast()).toMatchObject({ message: en.onboarding.sessionExpired, tone: 'info' });
});

test('the replay saves it once under the same key and swaps in the server id', async () => {
  server.mode = 'expired';
  await log();
  server.mode = 'ok';
  await flush();
  await flush();

  expect(server.posts).toHaveLength(2);
  expect(server.posts[1]).toEqual(server.posts[0]);
  expect(server.saved.size).toBe(1);
  expect(pendingCount()).toBe(0);
  expect(items().map((it) => it.id)).toEqual([server.posts[0].key]);
});

test('it survives a restart and is replayed under the same key', async () => {
  server.mode = 'expired';
  await log();
  __resetMemoryForTests();
  server.mode = 'ok';
  await flush();

  expect(server.posts).toHaveLength(2);
  expect(server.posts[1]).toEqual(server.posts[0]);
});

test.each([400, 403, 422])('a %i is not queued', async (status) => {
  answerOnce(status);
  await log();
  expect(pendingCount()).toBe(0);
  expect(toast()).toBeNull();
});

test('a refresh that works after the 401 saves the log without queueing it', async () => {
  refresh.mockResolvedValue('fresh');
  answerOnce(401);
  await log();

  expect(refresh).toHaveBeenCalledTimes(1);
  expect(server.saved.size).toBe(1);
  expect(pendingCount()).toBe(0);
  expect(items().map((it) => it.id)).toEqual([server.posts[0].key]);
  expect(toast()).toBeNull();
});

test('a log that cannot reach the server is queued without the sign in message', async () => {
  server.mode = 'down';
  await log();
  expect(pendingCount()).toBe(1);
  expect(toast()).toBeNull();
});
