// PHASE4_ROWS.md row 31: swiping away a scan made in this session deletes the server
// row behind it once, stops its poller and sends one discard signal. Real store, API client, poller and queue;
// fetch is mocked (foodServerMock.ts).
import { api, type FoodLog, type ScanPipelineStart } from '@/lib/api';
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { deleteFoodItem, logMeal } from '@/lib/data/mutations';
import { discardScannedItem, saveScannedItem, scanChainsSettled, startPhotoScan } from '@/lib/data/scan';
import { __resetForTests, flush, pendingCount } from '@/lib/offline/queue';
import { answerOnce, installFoodServer, type FoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const DAY = '2026-11-30';
const PASTA = { name: 'Pasta', quantityG: 100, calories: 200, protein: 10, carbs: 30, fat: 4 };

let server: FoodServer;
let serverId: string;
let sessionId: string;
let correction: jest.SpyInstance;
let count = 0;
const settle = () => new Promise((r) => setImmediate(r));
const items = () => (useFoodStore.getState().byDate[DAY] ?? []).flatMap((m) => m.items);
const polls = () =>
  (globalThis.fetch as unknown as jest.Mock).mock.calls.filter(([url, init]) => init.method === 'GET' && url.includes(serverId)).length;

const serverRow = (status: string): FoodLog => ({
  id: serverId,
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
  status,
  scan_results: { scan_session_id: sessionId },
  created_at: `${DAY}T02:00:00Z`,
  version: '1',
});

async function pollTime() {
  await jest.advanceTimersByTimeAsync(10_000);
  await settle();
}
async function swipe(id: string) {
  deleteFoodItem(id);
  await settle();
}
async function replay() {
  await flush();
  await settle();
}

/** A photo scan the pipeline has taken, whose row on the server has `status`. */
async function scan(status: 'analyzing' | 'ready' | 'failed'): Promise<string> {
  server.rows = [serverRow(status)];
  const started: ScanPipelineStart = { log_id: serverId, scan_session_id: sessionId, status: 'analyzing' };
  jest.spyOn(api.scan, 'pipeline').mockResolvedValue(started);
  startPhotoScan('IMG', 'image/jpeg', 'camera', 'Lunch');
  await pollTime();
  expect(items()).toEqual([expect.objectContaining({ serverLogId: serverId })]);
  expect(items()[0].status).toBe(status === 'analyzing' ? undefined : status);
  return items()[0].id;
}

/** Nothing was left behind: one delete, no row on either side, nothing queued. */
async function expectGone() {
  expect([server.deletes, server.rows, pendingCount()]).toEqual([[serverId], [], 0]);
  await hydrateFoodLog(DAY);
  expect(items()).toEqual([]);
}

beforeEach(async () => {
  jest.useFakeTimers({ doNotFake: ['setImmediate', 'nextTick', 'queueMicrotask'] });
  await __resetForTests();
  useFoodStore.getState().reset();
  useFoodStore.getState().setSelectedDate(DAY);
  server = installFoodServer();
  count += 1;
  serverId = `55555555-5555-4555-8555-${String(count).padStart(12, '0')}`;
  sessionId = `swipe-session-${count}`;
  correction = jest.spyOn(api.scan, 'correction').mockResolvedValue({ success: true, calibration_updated: false });
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('a failed scan: one delete, for its server row', async () => {
  await swipe(await scan('failed'));
  await expectGone();
});

test('a scan still analysing: one delete, and the poller stops', async () => {
  const id = await scan('analyzing');
  const before = polls();
  expect(before).toBeGreaterThan(0);
  await swipe(id);
  await pollTime();
  expect(polls()).toBe(before);
  await expectGone();
});

test('a scan with no server row: no delete', async () => {
  const id = logMeal('Lunch', PASTA, 'photo', true, DAY);
  useFoodStore.getState().updateScannedItem(id, { status: 'failed' });
  await swipe(id);
  expect([server.deletes, items(), pendingCount()]).toEqual([[], [], 0]);
});

test.each(['failed', 'analyzing'] as const)('swiped twice while %s: one delete', async (status) => {
  const id = await scan(status);
  deleteFoodItem(id);
  await swipe(id);
  await swipe(id);
  await expectGone();
});

test('offline: the delete is queued once, the row stays hidden, and it is sent once back online', async () => {
  const id = await scan('failed');
  server.mode = 'down';
  await swipe(id);
  await swipe(id);
  expect([items(), pendingCount()]).toEqual([[], 1]);

  server.mode = 'ok';
  server.deletes.length = 0;
  await hydrateFoodLog(DAY);
  expect(items()).toEqual([]);
  await replay();
  await replay();
  await expectGone();
});

test('a confirmed scan still queued: the confirm is dropped and its server row deleted', async () => {
  const id = await scan('ready');
  server.mode = 'down';
  saveScannedItem(id);
  await settle();
  expect(pendingCount()).toBe(1);

  server.mode = 'ok';
  server.posts.length = 0;
  await swipe(id);
  await replay();
  expect(server.posts).toEqual([]);
  await expectGone();
});

test('a confirm still on the wire: the row is deleted only after its answer, and once', async () => {
  const id = await scan('ready');
  let answer: (res: unknown) => void = () => {};
  (globalThis.fetch as unknown as jest.Mock).mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
  saveScannedItem(id);
  await swipe(id);
  expect(server.deletes).toEqual([]);

  answer({ ok: true, status: 201, json: async () => ({ data: { id: serverId, version: '2' }, error: null }) });
  await settle();
  await expectGone();
});

describe('the discard signal', () => {
  const expectOneSignal = (seen: object = {}) =>
    expect(correction.mock.calls).toEqual([
      [expect.objectContaining({ scan_session_id: sessionId, correction_type: 'discard', food_name_corrected: '', ...seen })],
    ]);
  /** A scan the pipeline has not answered yet. */
  const waitingScan = () => {
    let answer: () => void = () => {};
    jest.spyOn(api.scan, 'pipeline').mockReturnValue(
      new Promise((resolve) => {
        answer = () => resolve({ log_id: serverId, scan_session_id: sessionId, status: 'analyzing' });
      }),
    );
    startPhotoScan('IMG', 'image/jpeg', 'camera', 'Lunch');
    const answered = async () => {
      answer();
      await scanChainsSettled();
      await settle();
    };
    return { id: items()[0].id, answered };
  };
  /** Holds the answer to the next request, the confirm. */
  const heldConfirm = () => {
    let answer: () => void = () => {};
    (globalThis.fetch as unknown as jest.Mock).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          answer = () => resolve({ ok: true, status: 201, json: async () => ({ data: { id: serverId, version: '2' }, error: null }) });
        }),
    );
    return async () => {
      answer();
      await settle();
    };
  };

  test('a ready scan: one signal, with the estimate that was on screen', async () => {
    await swipe(await scan('ready'));
    expectOneSignal({ food_name_original: 'Pasta', weight_original_g: 100, calories_original: 200, macro_source_original: 'pipeline' });
  });

  test('swiped again, or discarded after the swipe: none added', async () => {
    const id = await scan('ready');
    await swipe(id);
    await swipe(id);
    discardScannedItem(id);
    await settle();
    expectOneSignal();
  });

  test('discarded on its card: one signal', async () => {
    discardScannedItem(await scan('ready'));
    await settle();
    expectOneSignal();
  });

  test('swiped again after the server refused the delete and the row came back: none added', async () => {
    const id = await scan('ready');
    answerOnce(422);
    await swipe(id);
    await hydrateFoodLog(DAY);
    expect(items()).toEqual([expect.objectContaining({ id: serverId })]);
    await swipe(serverId);
    expectOneSignal();
    await expectGone();
  });

  test.each(['failed', 'analyzing'] as const)('a scan %s: one signal, and none from the poller', async (status) => {
    const id = await scan(status);
    await swipe(id);
    server.rows = [serverRow('ready')];
    await pollTime();
    expectOneSignal();
  });

  test('a poll already sent when the scan is swiped adds none', async () => {
    const id = await scan('analyzing');
    let answer: () => void = () => {};
    (globalThis.fetch as unknown as jest.Mock).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          answer = () => resolve({ ok: true, status: 200, json: async () => ({ data: serverRow('ready'), error: null }) });
        }),
    );
    await pollTime();
    await swipe(id);
    answer();
    await settle();
    expectOneSignal();
    expect(items()).toEqual([]);
  });

  test('before the pipeline answers: sent on the answer, once', async () => {
    const { id, answered } = waitingScan();
    await swipe(id);
    await swipe(id);
    expect(correction).not.toHaveBeenCalled();
    await answered();
    await pollTime();
    expectOneSignal();
    await expectGone();
  });

  test('before the pipeline answers, then a sign out: none under the next account', async () => {
    const { id, answered } = waitingScan();
    await swipe(id);
    await resetAllStores();
    await answered();
    expect(correction).not.toHaveBeenCalled();
  });

  test('the pipeline and the direct scan both fail: none', async () => {
    jest.spyOn(api.scan, 'pipeline').mockRejectedValue(new Error('down'));
    jest.spyOn(api.scan, 'analyze').mockRejectedValue(new Error('down'));
    startPhotoScan('IMG', 'image/jpeg', 'camera', 'Lunch');
    await swipe(items()[0].id);
    await scanChainsSettled();
    await settle();
    expect(correction).not.toHaveBeenCalled();
  });

  test.each([
    ['made in this session', () => scan('ready')],
    [
      'read from the server',
      async () => {
        server.rows = [serverRow('ready')];
        await hydrateFoodLog(DAY);
        return items()[0].id;
      },
    ],
  ])('a queued confirm of a scan %s: one signal, and no confirm is sent', async (_name, card) => {
    const id = await card();
    server.mode = 'down';
    saveScannedItem(id);
    await settle();
    expect([correction.mock.calls.length, pendingCount()]).toEqual([0, 1]);
    server.mode = 'ok';
    server.posts.length = 0;
    await swipe(id);
    await swipe(id);
    await replay();
    expectOneSignal({ food_name_original: 'Pasta' });
    expect(server.posts).toEqual([]);
    await expectGone();
  });

  test('a confirm on the wire: sent after its answer, once', async () => {
    const id = await scan('ready');
    const answered = heldConfirm();
    saveScannedItem(id);
    await swipe(id);
    await swipe(id);
    expect(correction).not.toHaveBeenCalled();
    await answered();
    expectOneSignal();
    await expectGone();
  });

  test('a ready scan the user keeps: none, then or when the food is removed later', async () => {
    const id = await scan('ready');
    const answered = heldConfirm();
    saveScannedItem(id);
    await answered();
    await pollTime();
    expect(items()).toEqual([expect.objectContaining({ id: serverId, status: 'confirmed' })]);
    expect(correction).not.toHaveBeenCalled();
    await swipe(id);
    expect(server.deletes).toEqual([serverId]);
    expect(correction).not.toHaveBeenCalled();
  });

  test('a kept scan read back from the server: none when it is removed', async () => {
    server.rows = [serverRow('confirmed')];
    await hydrateFoodLog(DAY);
    await swipe(serverId);
    expect(server.deletes).toEqual([serverId]);
    expect(correction).not.toHaveBeenCalled();
  });

  test('a food that was not scanned: none', async () => {
    await swipe(logMeal('Lunch', PASTA, 'manual', false, DAY));
    expect(correction).not.toHaveBeenCalled();
  });
});
