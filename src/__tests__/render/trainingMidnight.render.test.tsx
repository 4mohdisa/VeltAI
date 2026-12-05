/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide", "customExportConditions": ["require", "react-native"]}
 */
// PHASE4_ROWS.md row 31: Training left open past midnight reads and shows the new day, in
// its sessions and its energy. Mounts the real screen, hooks and API client with a fake
// clock and timers, in Adelaide; fetch and AppState are mocked.
import { AppState } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import TrainingDetailScreen from '@/app/dashboard/training';
import { fromIso } from '@/lib/date/localDate';
import { formatRelativeDate } from '@/lib/formatting';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonCard: () => null }));

// A Tuesday and the Wednesday after it: one calendar week, so its rows are kept.
const DAY = '2026-12-01';
const NEXT = '2026-12-02';
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const SESSIONS = [
  { id: 's1', user_id: 'u1', date: DAY, name: 'Push day', notes: null, duration_minutes: 42, created_at: DAY },
  { id: 's2', user_id: 'u1', date: NEXT, name: 'Pull day', notes: null, duration_minutes: 35, created_at: NEXT },
];
const BURNED: Record<string, number> = { [DAY]: 210, [NEXT]: 180 };
const energyDay = (date: string) => ({
  date,
  calories_in: 1500,
  calories_out_bmr: 1600,
  calories_out_exercise: BURNED[date],
  calories_out_total: 1800,
  net_balance: -300,
  target: 2000,
  variance: -500,
  status: 'deficit',
});

let reads: string[];
let tree: ReturnType<typeof renderScreen>;

function answer(url: string): unknown {
  const { pathname, searchParams } = new URL(url);
  if (pathname === '/api/energy-balance/week') {
    return { days: [DAY, NEXT].filter((d) => d <= (searchParams.get('end') ?? '')).map(energyDay) };
  }
  return SESSIONS.filter((s) => s.date <= (searchParams.get('to') ?? ''));
}
const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
const has = (text: string) => findAll(tree, (p) => [p.children].flat().join('') === text).length > 0;
const shown = () => ({
  days: [DAY, NEXT].map((d) => has(formatRelativeDate(fromIso(d)))),
  sessions: ['Push day · 42 min', 'Pull day · 35 min'].filter(has),
  burned: ['210', '390'].filter((kcal) => findAll(tree, (p) => typeof p.children === 'string' && p.children.includes(`${kcal} kcal`)).length > 0),
});

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 1, 23, 50) });
  jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: () => undefined });
  reads = [];
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async (url: string) => {
    const { pathname, search } = new URL(url);
    reads.push(`${pathname}${search}`);
    return { ok: true, status: 200, json: async () => ({ data: answer(url), error: null }) };
  });
});
afterEach(() => {
  act(() => tree.unmount());
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('after midnight the sessions and the energy of the new day are read and shown', async () => {
  tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <TrainingDetailScreen />
    </SafeAreaProvider>,
  );
  await pass(1000);
  expect(shown()).toEqual({ days: [true, false], sessions: ['Push day · 42 min'], burned: ['210'] });

  reads = [];
  await pass(10 * 60_000);
  expect(shown()).toEqual({ days: [true, true], sessions: ['Push day · 42 min', 'Pull day · 35 min'], burned: ['390'] });
  expect(reads.sort()).toEqual([
    '/api/energy-balance/week?end=2026-11-25',
    `/api/energy-balance/week?end=${NEXT}`,
    `/api/gym/sessions?from=2026-11-19&to=${NEXT}`,
  ]);
});
