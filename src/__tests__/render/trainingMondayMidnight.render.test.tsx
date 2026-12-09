/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide", "customExportConditions": ["require", "react-native"]}
 */
// PHASE4_ROWS.md row 31: Training left open from Sunday night into Monday. The energy held
// is last week's, none of it in the new week, so until the new read lands the energy card
// waits; it used to say "No energy data" for a week it had not read yet. The real screen,
// hooks and API client run with a fake clock in Adelaide; fetch and AppState are mocked.
import { AppState } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import TrainingDetailScreen from '@/app/dashboard/training';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonCard: () => null }));

const SUNDAY = '2026-11-29';
const MONDAY = '2026-11-30';
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const SESSIONS = [{ id: 's1', user_id: 'u1', date: SUNDAY, name: 'Push day', notes: null, duration_minutes: 42, created_at: SUNDAY }];

/** The 7 days ending on `end`, every one of them, as the server sends them. */
function week(end: string) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(`${end}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 6 + i);
    const date = d.toISOString().slice(0, 10);
    return {
      date,
      calories_in: 1500,
      calories_out_bmr: 1600,
      calories_out_exercise: date === MONDAY ? 321 : 200,
      calories_out_total: 1800,
      net_balance: -300,
      target: 2000,
      variance: -500,
      status: 'deficit',
    };
  });
}

let tree: ReturnType<typeof renderScreen>;
let releaseMonday: () => void;

const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
const has = (text: string) => findAll(tree, (p) => [p.children].flat().join('') === text).length > 0;

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 10, 29, 23, 50) });
  jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: () => undefined });
  const mondayLanded = new Promise<void>((resolve) => {
    releaseMonday = resolve;
  });
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async (url: string) => {
    const { pathname, searchParams } = new URL(url);
    const end = searchParams.get('end') ?? '';
    if (pathname === '/api/energy-balance/week' && end === MONDAY) await mondayLanded;
    const data = pathname === '/api/energy-balance/week' ? { days: week(end) } : SESSIONS;
    return { ok: true, status: 200, json: async () => ({ data, error: null }) };
  });
});
afterEach(() => {
  act(() => tree.unmount());
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('past midnight into Monday the energy card waits for the new week, not "No energy data"', async () => {
  tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <TrainingDetailScreen />
    </SafeAreaProvider>,
  );
  await pass(1000);
  expect(has(en.dashboard.trainingEnergyAttributed.replace('{{value}}', '1,400 kcal'))).toBe(true);

  await pass(10 * 60_000);
  expect(has(en.dashboard.trainingNoEnergyTitle)).toBe(false);
  expect(has(en.dashboard.energyLoadFailed)).toBe(false);

  releaseMonday();
  await pass(1000);
  expect(has(en.dashboard.trainingEnergyAttributed.replace('{{value}}', '321 kcal'))).toBe(true);
});
