// PHASE4_ROWS.md row 31: a read of the food log answered after its user signed out, or
// after another account signed in, shows nothing. Real store, API client and queue; fetch
// is mocked (foodServerMock.ts), secure-store is the in-memory jest mock.
import type { FoodLog } from '@/lib/api';
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { __resetForTests, enqueue, setQueueAccount } from '@/lib/offline/queue';
import { installFoodServer, type FoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const DAY = '2026-11-30';
const row = (id: string, food_name: string) =>
  ({ id, date: DAY, meal_type: 'Lunch', food_name, quantity: 100, unit: 'g', calories: 200, protein: 10, carbs: 30, fat: 4, source: 'manual', created_at: `${DAY}T02:00:00Z`, version: '1' }) as FoodLog;
const OATS = row('13131313-1313-4313-8313-000000000001', 'Oats');
const RICE = row('13131313-1313-4313-8313-000000000002', 'Rice');

let server: FoodServer;
const settle = () => new Promise((r) => setImmediate(r));
const shown = () => (useFoodStore.getState().byDate[DAY] ?? []).flatMap((m) => m.items.map((it) => it.name));

/** Begin a read of `rows`, and hold it until the returned function answers it. */
async function holdRead(rows: FoodLog[]): Promise<() => Promise<void>> {
  let answer: () => void = () => undefined;
  (globalThis.fetch as unknown as jest.Mock).mockImplementationOnce(
    () => new Promise((resolve) => (answer = () => resolve({ ok: true, status: 200, json: async () => ({ data: rows, error: null }) }))),
  );
  const read = hydrateFoodLog(DAY);
  await settle();
  return () => {
    answer();
    return read;
  };
}
async function signOut() {
  await resetAllStores();
  await setQueueAccount(null);
}

beforeEach(async () => {
  await __resetForTests();
  useFoodStore.getState().reset();
  server = installFoodServer();
  await setQueueAccount('user-a');
});

test('a read for the signed in account sets the list', async () => {
  const answer = await holdRead([OATS]);
  await answer();
  expect(shown()).toEqual(['Oats']);
});

test.each([
  ['a sign-out', {}],
  ['an expired session', { keepOnboarding: true }],
])('a read answered after %s is dropped, before Clerk has ended the session too', async (_name, purge) => {
  const answer = await holdRead([OATS]);
  await resetAllStores(purge);
  await answer();
  expect(shown()).toEqual([]);
});

test('a read answered after the account has gone is dropped', async () => {
  const answer = await holdRead([OATS]);
  await signOut();
  await answer();
  expect(shown()).toEqual([]);
});

test('a read of one account is dropped once another has signed in, and leaves their list', async () => {
  const answer = await holdRead([OATS]);
  await signOut();
  await setQueueAccount('user-b');
  server.rows = [RICE];
  await hydrateFoodLog(DAY);
  await answer();
  expect(shown()).toEqual(['Rice']);
});

test('a read of one account does not show under another that has not read yet', async () => {
  const answer = await holdRead([OATS]);
  await signOut();
  await setQueueAccount('user-b');
  await enqueue('/api/food/logs', { date: DAY, meal_type: 'Lunch', food_name: 'Toast' });
  await answer();
  expect(shown()).toEqual([]);
});
