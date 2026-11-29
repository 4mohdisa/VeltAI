// PHASE4_ROWS.md row 31: discarding a scan deletes its server row exactly once, through
// the offline queue when there is no network. Real store, API client and queue; fetch
// is mocked (foodServerMock.ts), secure-store is the in-memory jest mock.
import { api, type FoodLog, type ScanPipelineStart } from '@/lib/api';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { deleteFoodItem, logMeal } from '@/lib/data/mutations';
import { discardScannedItem, scanChainsSettled, startMultiPhotoScan, startPhotoScan } from '@/lib/data/scan';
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

describe.each([
  ['a single photo', 'pipeline', () => startPhotoScan('IMG', 'image/jpeg', 'camera', 'Lunch')],
  [
    'several angles',
    'pipelineMulti',
    () => startMultiPhotoScan([{ image_base64: 'A', angle: 'top' }, { image_base64: 'B', angle: 'side' }], 'Lunch'),
  ],
] as const)('%s, still waiting for the pipeline', (_name, method, start) => {
  let answer: (scan: ScanPipelineStart) => void;
  let refuse: (e: Error) => void;

  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['setImmediate', 'nextTick', 'queueMicrotask'] });
    useFoodStore.getState().setSelectedDate(DAY);
    jest.spyOn(api.scan, method).mockReturnValue(
      new Promise((resolve, reject) => {
        answer = resolve;
        refuse = reject;
      }),
    );
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  const waitingScan = () => {
    start();
    expect(items().map((it) => [it.pending, it.serverLogId])).toEqual([[true, undefined]]);
    return items()[0].id;
  };
  const answered = async () => {
    answer({ log_id: SERVER_ID, scan_session_id: 's1', status: 'analyzing' });
    await scanChainsSettled();
    await settle();
  };
  const polls = () =>
    (globalThis.fetch as unknown as jest.Mock).mock.calls.filter(([url, init]) => init.method === 'GET' && url.includes(SERVER_ID)).length;
  const pollTime = async () => {
    await jest.advanceTimersByTimeAsync(10_000);
    await settle();
  };

  test.each([
    ['discarded', discardScannedItem],
    ['swiped away', deleteFoodItem],
  ])('%s: the answer deletes the row once, and it is never shown or polled', async (_how, remove) => {
    remove(waitingScan());
    await settle();
    expect(server.deletes).toEqual([]);
    await answered();
    expect([server.deletes, server.rows, items()]).toEqual([[SERVER_ID], [], []]);
    server.rows = [{ ...ROW }];
    await hydrateFoodLog(DAY);
    await pollTime();
    expect([items(), polls(), pendingCount()]).toEqual([[], 0, 0]);
  });

  test('discarded twice: one delete', async () => {
    const id = waitingScan();
    discardScannedItem(id);
    discardScannedItem(id);
    await answered();
    discardScannedItem(id);
    await settle();
    expect(server.deletes).toEqual([SERVER_ID]);
  });

  test('a row a refresh showed before the answer goes with it', async () => {
    discardScannedItem(waitingScan());
    await hydrateFoodLog(DAY);
    expect(items()).toHaveLength(1);
    await answered();
    expect([server.deletes, items()]).toEqual([[SERVER_ID], []]);
  });

  test('a delete that failed offline stays hidden and is sent by the next flush', async () => {
    discardScannedItem(waitingScan());
    server.mode = 'down';
    await answered();
    expect([server.deletes, pendingCount()]).toEqual([[SERVER_ID], 1]);

    server.mode = 'ok';
    await hydrateFoodLog(DAY);
    expect(items()).toEqual([]);
    await replay();
    await replay();
    expect(server.deletes).toEqual([SERVER_ID, SERVER_ID]);
    expect([server.rows, pendingCount()]).toEqual([[], 0]);
  });

  test('discarded after the answer: the row is polled until then, and deleted once', async () => {
    const id = waitingScan();
    await answered();
    expect(items()).toEqual([expect.objectContaining({ id, serverLogId: SERVER_ID })]);
    server.rows[0].status = 'analyzing';
    await pollTime();
    const before = polls();
    expect(before).toBeGreaterThan(0);
    await discard(id);
    await pollTime();
    expect([server.deletes, items(), polls()]).toEqual([[SERVER_ID], [], before]);
  });

  test('cleared by a sign out: the answer is neither polled nor deleted', async () => {
    waitingScan();
    useFoodStore.getState().reset();
    await answered();
    await pollTime();
    expect([server.deletes, polls()]).toEqual([[], 0]);
  });

  test('refused by the pipeline after the discard: nothing to delete', async () => {
    jest.spyOn(api.scan, 'analyze').mockRejectedValue(new Error('down'));
    discardScannedItem(waitingScan());
    refuse(new Error('down'));
    await scanChainsSettled();
    await settle();
    expect([server.deletes, items(), pendingCount()]).toEqual([[], [], 0]);
  });
});
