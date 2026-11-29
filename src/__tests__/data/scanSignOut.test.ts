// PHASE4_ROWS.md row 31: a sign out stops every scan poller, so the next account never
// polls the last one's scans. Real store, API client, poller and sign-out purge; fetch
// is mocked (foodServerMock.ts).
import { api, type FoodLog, type ScanPipelineStart } from '@/lib/api';
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { activePollers } from '@/lib/data/mutations';
import { scanChainsSettled, scanEntryOf, startMultiPhotoScan, startPhotoScan } from '@/lib/data/scan';
import { __resetForTests } from '@/lib/offline/queue';
import { installFoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const DAY = '2026-11-30';
const SCANS = ['77777777-7777-4777-8777-000000000001', '77777777-7777-4777-8777-000000000002'];

const settle = () => new Promise((r) => setImmediate(r));
const items = () => Object.values(useFoodStore.getState().byDate).flatMap((meals) => meals.flatMap((m) => m.items));
const fetchMock = () => globalThis.fetch as unknown as jest.Mock;
const polls = () => fetchMock().mock.calls.filter(([url]) => SCANS.some((id) => String(url).includes(id))).length;
const started = (id: string): ScanPipelineStart => ({ log_id: id, scan_session_id: `s-${id}`, status: 'analyzing' });

async function pass(ms: number) {
  await jest.advanceTimersByTimeAsync(ms);
  await settle();
}

beforeEach(async () => {
  jest.useFakeTimers({ doNotFake: ['setImmediate', 'nextTick', 'queueMicrotask'] });
  await resetAllStores();
  await __resetForTests();
  useFoodStore.getState().setSelectedDate(DAY);
  const server = installFoodServer();
  server.rows = SCANS.map((id) => ({ id, date: DAY, status: 'analyzing' }) as FoodLog);
  jest.spyOn(api.scan, 'pipeline').mockResolvedValue(started(SCANS[0]));
  jest.spyOn(api.scan, 'pipelineMulti').mockResolvedValue(started(SCANS[1]));
  startPhotoScan('IMG', 'image/jpeg', 'label', 'Lunch');
  startMultiPhotoScan([{ image_base64: 'A', angle: 'top' }, { image_base64: 'B', angle: 'side' }], 'Lunch');
  await scanChainsSettled();
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test.each([
  ['a sign out', () => resetAllStores()],
  ['an expired session', () => resetAllStores({ keepOnboarding: true })],
])('%s: no scan is polled again, and the next account sees none of them', async (_name, signOut) => {
  await pass(4000);
  const before = polls();
  expect([before, activePollers.size, items().length]).toEqual([2, 2, 2]);
  const { id } = items()[0];
  expect(scanEntryOf(id)).toBe('label');

  await signOut();
  installFoodServer();
  await pass(200_000);
  await hydrateFoodLog(DAY);
  expect([polls(), activePollers.size, items()]).toEqual([0, 0, []]);
  expect(scanEntryOf(id)).toBe('camera');
});

test('an answer to a poll already sent writes nothing after the sign out', async () => {
  const answers: ((res: unknown) => void)[] = [];
  fetchMock().mockImplementation(() => new Promise((resolve) => answers.push(resolve)));
  await pass(4000);
  expect(answers).toHaveLength(2);

  await resetAllStores();
  let writes = 0;
  const unsubscribe = useFoodStore.subscribe(() => (writes += 1));
  const ready = { id: SCANS[0], food_name: 'Pasta', quantity: 100, calories: 200, protein: 10, carbs: 30, fat: 4, status: 'ready' };
  answers.forEach((answer) => answer({ ok: true, status: 200, json: async () => ({ data: ready, error: null }) }));
  await pass(200_000);
  unsubscribe();
  expect([writes, items(), answers.length]).toEqual([0, [], 2]);
});
