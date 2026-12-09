/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide", "customExportConditions": ["require", "react-native"]}
 */
// PHASE4_ROWS.md row 31: This week left open past midnight reads the fourteen days up to
// the new day, and shows that day as today. Mounts the real screen, hook and API client
// with a fake clock and timers, in Adelaide; fetch and AppState are mocked.
import { AppState } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import WeekDetailScreen from '@/app/dashboard/week';
import { dayMonth, weekdayShort } from '@/lib/data/energyRange';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonCard: () => null }));

const BEFORE = '2026-11-30';
const DAY = '2026-12-01';
const NEXT = '2026-12-02';
const DAYS = [BEFORE, DAY, NEXT];
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const energyDay = (date: string) => ({
  date,
  calories_in: 1500,
  calories_out_bmr: 1600,
  calories_out_exercise: 200,
  calories_out_total: 1800,
  net_balance: -300,
  target: 2000,
  variance: null,
  status: 'deficit',
});

let reads: string[];
let tree: ReturnType<typeof renderScreen>;

const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
const has = (text: string) => findAll(tree, (p) => p.children === text).length > 0;
const shown = () => ({
  range: DAYS.filter((d) => has(`${dayMonth(BEFORE)}${en.dashboard.rangeSeparator}${dayMonth(d)}`)),
  selected: DAYS.filter(
    (d) =>
      findAll(
        tree,
        (p) =>
          typeof p.accessibilityLabel === 'string' &&
          p.accessibilityLabel.startsWith(`${weekdayShort(d)}:`) &&
          (p.accessibilityState as { selected?: boolean })?.selected === true,
      )
        .length > 0,
  ),
  breakdown: [en.foodLog.today, en.history.yesterday, 'Mon 30 Nov'].filter(
    (label) => findAll(tree, (p) => p.label === label).length > 0,
  ),
});

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 1, 23, 50) });
  jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: () => undefined });
  reads = [];
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async (url: string) => {
    const { pathname, search, searchParams } = new URL(url);
    reads.push(`${pathname}${search}`);
    const days = DAYS.filter((d) => d <= (searchParams.get('end') ?? '')).map(energyDay);
    return { ok: true, status: 200, json: async () => ({ data: { days }, error: null }) };
  });
});
afterEach(() => {
  act(() => tree.unmount());
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('after midnight the windows up to the new day are read, and it is shown as today', async () => {
  tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <WeekDetailScreen />
    </SafeAreaProvider>,
  );
  await pass(1000);
  expect(reads).toEqual([`/api/energy-balance/week?end=${DAY}`, '/api/energy-balance/week?end=2026-11-24']);
  expect(shown()).toEqual({ range: [DAY], selected: [DAY], breakdown: [en.foodLog.today, en.history.yesterday] });

  reads = [];
  await pass(10 * 60_000);
  expect(reads).toEqual([`/api/energy-balance/week?end=${NEXT}`, '/api/energy-balance/week?end=2026-11-25']);
  expect(shown()).toEqual({ range: [NEXT], selected: [NEXT], breakdown: [en.foodLog.today, en.history.yesterday, 'Mon 30 Nov'] });
});
