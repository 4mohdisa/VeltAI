// PHASE4_ROWS.md row 31, bug 2: the direct scan (POST /api/scan) runs when the pipeline is
// unavailable and saves its answer with no review, so it is held to the per-entry bound
// (src/lib/food/entryLimits.ts) itself. An answer past it, malformed or null shows the
// failed card and saves nothing. Real store and queue; the scan calls are mocked, fetch is
// foodServerMock.ts.
import { useToastStore } from '@/components/display/toastStore';
import { api, type ScanResult } from '@/lib/api';
import { useFoodStore } from '@/lib/data/foodStore';
import { scanChainsSettled, startPhotoScan } from '@/lib/data/scan';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests, pendingCount } from '@/lib/offline/queue';
import { installFoodServer, type FoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const PASTA: ScanResult = {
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
  scan_session_id: 'session-1',
};

let server: FoodServer;
const settle = () => new Promise((r) => setImmediate(r));
const items = () => Object.values(useFoodStore.getState().byDate).flatMap((meals) => meals.flatMap((m) => m.items));

beforeEach(async () => {
  await __resetForTests();
  useFoodStore.getState().reset();
  useFoodStore.getState().setSelectedDate('2026-11-20');
  useToastStore.getState().dismiss();
  server = installFoodServer();
  jest.spyOn(api.scan, 'pipeline').mockRejectedValue(new Error('503'));
});
afterEach(() => jest.restoreAllMocks());

async function directAnswers(answer: unknown) {
  jest.spyOn(api.scan, 'analyze').mockResolvedValue(answer as ScanResult);
  startPhotoScan('IMG', 'image/jpeg', 'camera', 'Lunch');
  await scanChainsSettled();
  await settle();
}

const expectFailedAndNothingSaved = () => {
  expect(items()).toEqual([expect.objectContaining({ status: 'failed' })]);
  expect([server.posts, pendingCount()]).toEqual([[], 0]);
};

test('an answer within the bound is still saved, with no toast', async () => {
  await directAnswers(PASTA);
  expect(server.posts).toEqual([expect.objectContaining({ path: '/api/scan/confirm', body: expect.objectContaining({ food_name: 'Pasta' }) })]);
  expect(items()).toEqual([expect.objectContaining({ name: 'Pasta', status: 'confirmed' })]);
  expect(useToastStore.getState().current).toBeNull();
});

test.each([
  ['calories', { calories: 20001 }],
  ['protein', { protein: 2001 }],
  ['fibre', { fibre: 2001 }],
  ['quantity', { quantity: 20001 }],
])('an answer past the bound on %s shows the failed card, says so and saves nothing', async (_field, over) => {
  await directAnswers({ ...PASTA, ...over });
  expectFailedAndNothingSaved();
  expect(useToastStore.getState().current).toMatchObject({ message: en.labelScan.amountTooLarge, tone: 'error' });
});

test.each([
  ['malformed', { ...PASTA, food_name: '' }],
  ['null', null],
])('a %s answer shows the failed card and saves nothing, as before', async (_kind, answer) => {
  await directAnswers(answer);
  expectFailedAndNothingSaved();
  expect(useToastStore.getState().current).toBeNull();
});
