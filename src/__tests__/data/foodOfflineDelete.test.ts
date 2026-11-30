// PHASE4_ROWS.md row 31: a synced food deleted with no network is queued, stays out of
// the log, and is deleted on the server once the queue is sent. Real store, API client
// and queue; fetch is mocked (foodServerMock.ts), secure-store is the in-memory jest
// mock.
import { useToastStore } from '@/components/display/toastStore';
import type { FoodLog } from '@/lib/api';
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { deleteFoodItem, editFoodItem, logMeal } from '@/lib/data/mutations';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests, __resetMemoryForTests, flush, pendingCount, setQueueAccount } from '@/lib/offline/queue';
import { answerOnce, installFoodServer, PAST_DEADLINE_MS, type FoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const DAY = '2026-11-30';
const OATS = '33333333-3333-4333-8333-333333333331';
const RICE = '33333333-3333-4333-8333-333333333332';
const row = (id: string, food_name: string): FoodLog => ({
  id,
  user_id: 'u1',
  date: DAY,
  meal_type: 'Lunch',
  food_name,
  brand: null,
  barcode: null,
  quantity: 100,
  unit: 'g',
  calories: 200,
  protein: 10,
  carbs: 30,
  fat: 4,
  fibre: 0,
  source: 'manual',
  created_at: `${DAY}T02:00:00Z`,
  version: '1',
});

let server: FoodServer;
const settle = () => new Promise((r) => setImmediate(r));
const refresh = () => hydrateFoodLog(DAY);
const shown = () => (useFoodStore.getState().byDate[DAY] ?? []).flatMap((m) => m.items.map((it) => it.name));
const toast = () => useToastStore.getState().current;

async function deleteOffline(id = OATS) {
  server.mode = 'down';
  deleteFoodItem(id);
  await settle();
  server.mode = 'ok';
  server.deletes.length = 0;
}
async function replay() {
  await flush();
  await settle();
}

beforeEach(async () => {
  await __resetForTests();
  useFoodStore.getState().reset();
  useToastStore.getState().dismiss();
  server = installFoodServer();
  server.rows = [row(OATS, 'Oats'), row(RICE, 'Rice')];
  await refresh();
});
afterEach(() => jest.useRealTimers());

test('an offline delete hides the food at once and after a refresh', async () => {
  await deleteOffline();
  expect(shown()).toEqual(['Rice']);
  expect(pendingCount()).toBe(1);
  await refresh();
  expect(shown()).toEqual(['Rice']);
});

test('a refresh while the delete is on the wire does not bring the food back', async () => {
  jest.useFakeTimers();
  server.mode = 'savedThenHangs';
  deleteFoodItem(OATS);
  server.rows = [row(OATS, 'Oats'), row(RICE, 'Rice')];
  await refresh();
  expect(shown()).toEqual(['Rice']);
  await jest.advanceTimersByTimeAsync(PAST_DEADLINE_MS);
  expect(pendingCount()).toBe(1);
});

test('reconnecting sends exactly one DELETE, and the food stays gone', async () => {
  await deleteOffline();
  await Promise.all([flush(), flush()]);
  await replay();
  expect(server.deletes).toEqual([OATS]);
  expect(server.rows.map((r) => r.id)).toEqual([RICE]);
  expect([pendingCount(), toast()]).toEqual([0, null]);
  await refresh();
  expect(shown()).toEqual(['Rice']);
});

test('a refresh that began before the replay landed does not bring the food back', async () => {
  await deleteOffline();
  const refreshing = refresh(); // reads the rows before the DELETE
  await flush();
  await refreshing;
  expect(shown()).toEqual(['Rice']);
});

test('a 404 on replay means it is already deleted: the entry goes, with no message', async () => {
  await deleteOffline();
  server.rows = [row(RICE, 'Rice')];
  await replay();
  expect([pendingCount(), toast()]).toEqual([0, null]);
});

test.each([401, 429, 500, 503])('a %i on replay keeps it queued and hidden', async (status) => {
  await deleteOffline();
  answerOnce(status);
  await replay();
  expect(pendingCount()).toBe(1);
  await refresh();
  expect(shown()).toEqual(['Rice']);
  await replay();
  expect(server.deletes).toEqual([OATS]);
  expect(pendingCount()).toBe(0);
});

test('no network on replay keeps it queued and hidden', async () => {
  await deleteOffline();
  server.mode = 'down';
  await replay();
  expect(pendingCount()).toBe(1);
  server.mode = 'ok';
  await refresh();
  expect(shown()).toEqual(['Rice']);
});

test('a delete the server keeps failing does not hold up the writes behind it', async () => {
  await deleteOffline();
  await deleteOffline(RICE);
  server.mode = 'down';
  logMeal('Lunch', { name: 'Toast', quantityG: 50, calories: 120, protein: 4, carbs: 22, fat: 2 }, 'manual', false, DAY);
  await settle();
  server.mode = 'ok';
  answerOnce(500);
  await replay();
  expect(server.deletes).toEqual([RICE]);
  expect(server.saved.size).toBe(1);
  expect(pendingCount()).toBe(1);
});

test.each([400, 403, 422])('a %i on replay drops it with a message, and the food comes back', async (status) => {
  await deleteOffline();
  answerOnce(status);
  await replay();
  expect(pendingCount()).toBe(0);
  expect(toast()).toMatchObject({ message: en.offlineQueue.discarded_one, tone: 'error' });
  expect(shown()).toEqual(['Oats', 'Rice']);
});

test.each([400, 403, 422, 500])('a %i is not queued, and a refresh brings the food back', async (status) => {
  answerOnce(status);
  deleteFoodItem(OATS);
  await settle();
  expect(pendingCount()).toBe(0);
  await refresh();
  expect(shown()).toEqual(['Oats', 'Rice']);
});

test('a delete that meets an expired session is sent once the same account is back', async () => {
  await setQueueAccount('user-a');
  answerOnce(401);
  deleteFoodItem(OATS);
  await settle();
  expect(pendingCount()).toBe(1);
  await refresh();
  expect(shown()).toEqual(['Rice']);
  await resetAllStores({ keepOnboarding: true });
  await setQueueAccount(null);
  await setQueueAccount('user-a');
  await replay();
  expect(server.deletes).toEqual([OATS]);
  expect(pendingCount()).toBe(0);
});

test('it survives a restart: hidden, then deleted once', async () => {
  await deleteOffline();
  __resetMemoryForTests();
  useFoodStore.getState().reset();
  await refresh();
  expect(shown()).toEqual(['Rice']);
  await replay();
  expect(server.deletes).toEqual([OATS]);
  expect(pendingCount()).toBe(0);
});

test('it replaces an edit of the same food still queued', async () => {
  server.mode = 'down';
  editFoodItem(OATS, { calories: 300 });
  await settle();
  await deleteOffline();
  expect(pendingCount()).toBe(1);
  server.patches.length = 0;
  await replay();
  expect([server.patches, server.deletes]).toEqual([[], [OATS]]);
  expect(toast()).toBeNull();
});

describe('after a sign-out', () => {
  beforeEach(async () => {
    await setQueueAccount('user-a');
    await deleteOffline();
    await resetAllStores();
    await setQueueAccount(null);
  });

  test('it waits, unsent, and is hidden and sent once when the same account is back', async () => {
    await replay();
    expect(pendingCount()).toBe(0);
    expect(server.deletes).toEqual([]);
    await setQueueAccount('user-a');
    await refresh();
    expect(shown()).toEqual(['Rice']);
    await replay();
    await replay();
    expect(server.deletes).toEqual([OATS]);
  });

  test('another account never sends it', async () => {
    await setQueueAccount('user-b');
    await replay();
    expect(pendingCount()).toBe(0);
    expect(server.deletes).toEqual([]);
    await refresh();
    expect(shown()).toEqual(['Oats', 'Rice']);
  });
});

test('a delete still on the wire at sign-out is not queued for the next account', async () => {
  let lose = () => {};
  (globalThis.fetch as unknown as jest.Mock).mockImplementationOnce(
    () => new Promise((_resolve, reject) => (lose = () => reject(new TypeError('Network request failed')))),
  );
  deleteFoodItem(OATS);
  await settle();
  await resetAllStores();
  lose();
  await settle();
  expect(pendingCount()).toBe(0);
});
