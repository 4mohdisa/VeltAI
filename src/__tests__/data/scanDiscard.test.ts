// PHASE4_ROWS.md row 31: discarding a scan deletes its server row exactly once, through
// the offline queue when there is no network. Real store, API client and queue; fetch
// is mocked (foodServerMock.ts), secure-store is the in-memory jest mock.
import type { FoodLog } from '@/lib/api';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { logMeal } from '@/lib/data/mutations';
import { discardScannedItem } from '@/lib/data/scan';
import { __resetForTests, flush, pendingCount } from '@/lib/offline/queue';
import { answerOnce, installFoodServer, type FoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const DAY = '2026-11-30';
const SERVER_ID = '44444444-4444-4444-8444-444444444444';
const PASTA = { name: 'Pasta', quantityG: 100, calories: 200, protein: 10, carbs: 30, fat: 4 };
const ROW: FoodLog = {
  id: SERVER_ID,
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
  status: 'ready',
  scan_results: { scan_session_id: 's1' },
  created_at: `${DAY}T02:00:00Z`,
  version: '1',
};

let server: FoodServer;
const settle = () => new Promise((r) => setImmediate(r));
const items = () => (useFoodStore.getState().byDate[DAY] ?? []).flatMap((m) => m.items);

/** A review card read from the server, under its row's id. */
const serverCard = async () => {
  await hydrateFoodLog(DAY);
  expect(items()).toEqual([expect.objectContaining({ id: SERVER_ID, serverLogId: SERVER_ID, status: 'ready' })]);
  return SERVER_ID;
};
/** A review card made in this session, under a local id, whose row is on the server. */
const sessionCard = async () => {
  const id = logMeal('Lunch', PASTA, 'photo', true, DAY);
  useFoodStore.getState().updateScannedItem(id, { status: 'ready', serverLogId: SERVER_ID });
  return id;
};

async function discard(id: string) {
  discardScannedItem(id);
  await settle();
}
async function replay() {
  await flush();
  await settle();
}

beforeEach(async () => {
  await __resetForTests();
  useFoodStore.getState().reset();
  server = installFoodServer();
  server.rows = [{ ...ROW }];
});

describe.each([
  ['a scan read from the server', serverCard],
  ['a scan made in this session', sessionCard],
])('%s', (_name, card) => {
  test('discarded online is deleted once, and nothing is queued', async () => {
    await discard(await card());
    expect(server.deletes).toEqual([SERVER_ID]);
    expect([server.rows, items(), pendingCount()]).toEqual([[], [], 0]);
    await replay();
    expect(server.deletes).toHaveLength(1);
  });

  test('discarded offline is queued once, stays hidden, and is deleted once back online', async () => {
    const id = await card();
    server.mode = 'down';
    await discard(id);
    expect([items(), pendingCount()]).toEqual([[], 1]);

    server.mode = 'ok';
    server.deletes.length = 0;
    await hydrateFoodLog(DAY);
    expect(items()).toEqual([]);
    await replay();
    await replay();
    expect(server.deletes).toEqual([SERVER_ID]);
    expect([server.rows, pendingCount()]).toEqual([[], 0]);
  });

  test('discarded again, offline, does not queue a second delete', async () => {
    const id = await card();
    server.mode = 'down';
    discardScannedItem(id);
    await discard(id);
    await discard(id);
    expect(pendingCount()).toBe(1);

    server.mode = 'ok';
    server.deletes.length = 0;
    await replay();
    expect(server.deletes).toEqual([SERVER_ID]);
  });

  test('discarded again, online, is not deleted twice', async () => {
    const id = await card();
    discardScannedItem(id);
    await discard(id);
    await discard(id);
    expect(server.deletes).toEqual([SERVER_ID]);
  });
});

test('a scan that never reached the server sends and queues nothing, and its draft goes', async () => {
  const id = logMeal('Lunch', PASTA, 'photo', true, DAY);
  useFoodStore.getState().updateScannedItem(id, { status: 'failed' });
  server.mode = 'down';
  await discard(id);
  expect([server.deletes, items(), pendingCount()]).toEqual([[], [], 0]);
});

test('a discard the server refused can be made again once the row is back', async () => {
  const id = await serverCard();
  answerOnce(500);
  await discard(id);
  expect(pendingCount()).toBe(0);
  await discard(await serverCard());
  expect(server.deletes).toEqual([SERVER_ID]);
  expect(server.rows).toEqual([]);
});
