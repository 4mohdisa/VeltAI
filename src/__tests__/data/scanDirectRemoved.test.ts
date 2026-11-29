// PHASE4_ROWS.md row 31: the direct scan (POST /api/scan) runs when the pipeline is
// unavailable, and saves its answer with no review. A scan removed meanwhile is not
// saved. Real store and queue; the scan calls are mocked, fetch is foodServerMock.ts.
import { api, type ScanResult } from '@/lib/api';
import { useFoodStore } from '@/lib/data/foodStore';
import { deleteFoodItem } from '@/lib/data/mutations';
import { discardScannedItem, scanChainsSettled, startMultiPhotoScan, startPhotoScan } from '@/lib/data/scan';
import { __resetForTests, pendingCount } from '@/lib/offline/queue';
import { installFoodServer, type FoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const DAY = '2026-11-20';

let server: FoodServer;
let sessionId: string;
let count = 0;
let refusePipeline: (e: Error) => void;
let answerDirect: (r: ScanResult) => void;
let analyze: jest.SpyInstance;
const settle = () => new Promise((r) => setImmediate(r));
const items = () => Object.values(useFoodStore.getState().byDate).flatMap((meals) => meals.flatMap((m) => m.items));

beforeEach(async () => {
  await __resetForTests();
  useFoodStore.getState().reset();
  useFoodStore.getState().setSelectedDate(DAY);
  server = installFoodServer();
  count += 1;
  sessionId = `session-${count}`;
  const pipeline = () =>
    new Promise<never>((_resolve, reject) => {
      refusePipeline = reject;
    });
  jest.spyOn(api.scan, 'pipeline').mockImplementation(pipeline);
  jest.spyOn(api.scan, 'pipelineMulti').mockImplementation(pipeline);
  analyze = jest.spyOn(api.scan, 'analyze').mockImplementation(
    () =>
      new Promise((resolve) => {
        answerDirect = resolve;
      }),
  );
});
afterEach(() => jest.restoreAllMocks());

async function pipelineUnavailable() {
  refusePipeline(new Error('503'));
  await settle();
}
async function directAnswered() {
  answerDirect({
    food_name: 'Pasta',
    brand: '',
    quantity: 100,
    unit: 'g',
    calories: 200,
    protein: 10,
    carbs: 30,
    fat: 4,
    fibre: 2,
    confidence: 0.9,
    scan_session_id: sessionId,
  });
  await scanChainsSettled();
  await settle();
}
/** Nothing sent, saved, queued or shown. */
const expectNothingSaved = () =>
  expect([server.posts, server.deletes, items(), pendingCount()]).toEqual([[], [], [], 0]);

describe.each([
  ['a single photo', () => startPhotoScan('IMG', 'image/jpeg', 'camera', 'Lunch')],
  [
    'several angles',
    () => startMultiPhotoScan([{ image_base64: 'A', angle: 'top' }, { image_base64: 'B', angle: 'side' }], 'Lunch'),
  ],
])('%s', (_name, start) => {
  const started = () => {
    start();
    expect(items()).toHaveLength(1);
    return items()[0].id;
  };

  test.each([
    ['swiped away', deleteFoodItem],
    ['discarded', discardScannedItem],
  ])('%s while the direct scan runs: the answer saves nothing, and neither does removing it again', async (_how, remove) => {
    const id = started();
    await pipelineUnavailable();
    expect(analyze).toHaveBeenCalledTimes(1);
    remove(id);
    await directAnswered();
    remove(id);
    await settle();
    expectNothingSaved();
  });

  test('removed before the pipeline gave up: the direct scan never runs', async () => {
    deleteFoodItem(started());
    await pipelineUnavailable();
    expect(analyze).not.toHaveBeenCalled();
    expectNothingSaved();
  });

  test('cleared by a sign out: the answer saves nothing', async () => {
    started();
    await pipelineUnavailable();
    useFoodStore.getState().reset();
    await directAnswered();
    expectNothingSaved();
  });

  test('still in the log: saved once, on the day it was started, after a move to another day', async () => {
    started();
    useFoodStore.getState().setSelectedDate('2026-11-21');
    await pipelineUnavailable();
    await directAnswered();
    expect(server.posts).toEqual([
      expect.objectContaining({
        path: '/api/scan/confirm',
        body: expect.objectContaining({ date: DAY, meal_type: 'Lunch', food_name: 'Pasta', fibre: 2, scan_session_id: sessionId }),
      }),
    ]);
    expect(items()).toEqual([expect.objectContaining({ name: 'Pasta', status: 'confirmed', pending: false })]);
    expect(server.deletes).toEqual([]);
  });
});
