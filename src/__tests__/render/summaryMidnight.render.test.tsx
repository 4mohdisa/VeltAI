/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide", "customExportConditions": ["require", "react-native"]}
 */
// PHASE4_ROWS.md row 31: Summary left open past midnight reads and shows the new day, and
// a past day chosen on the Food tab stays chosen. Mounts the real screen, stores and API
// client with a fake clock and timers, in Adelaide; fetch and AppState are mocked.
import { AppState } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import DashboardScreen from '@/app/(tabs)/index';
import { fromIso } from '@/lib/date/localDate';
import { useFoodStore } from '@/lib/data/foodStore';
import { useGymStore } from '@/lib/data/gymStore';
import { formatWeekdayDate } from '@/lib/formatting';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/components/ai', () => ({ MorningBriefCard: () => null }));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonCard: () => null }));
jest.mock('@/components/display/StreakFlame', () => ({ StreakFlame: () => null }));

const DAY = '2026-11-30';
const NEXT = '2026-12-01';
const PAST = '2026-11-27';
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const PROTEIN: Record<string, number> = { [DAY]: 32, [NEXT]: 57, [PAST]: 71 };
const EATEN: Record<string, number> = { [DAY]: 1510, [NEXT]: 260 };

const food = (date: string) => ({
  id: `aaaaaaaa-aaaa-4aaa-8aaa-${date.replace(/-/g, '').padStart(12, '0')}`,
  user_id: 'u1',
  date,
  meal_type: 'Lunch',
  food_name: 'Pasta',
  quantity: 100,
  unit: 'g',
  calories: 480,
  protein: PROTEIN[date],
  carbs: 46,
  fat: 16,
  fibre: 5,
  source: 'manual',
  status: 'confirmed',
  created_at: `${date}T02:00:00Z`,
});
const energyDay = (date: string) => ({
  date,
  calories_in: EATEN[date],
  calories_out_bmr: 1600,
  calories_out_exercise: 0,
  calories_out_total: 1600,
  net_balance: EATEN[date] - 1600,
  target: 2000,
  variance: EATEN[date] - 2000,
  status: 'deficit',
});
const SESSION = { id: 's1', user_id: 'u1', date: DAY, name: 'Push day', notes: null, duration_minutes: 42, created_at: DAY };
const STREAK = { current_streak: 11, longest_streak: 11, total_days: 11, last_gym_date: DAY, freeze_used: false, last_freeze_date: null };

let reads: string[];
let tree: ReturnType<typeof renderScreen>;

function answer(url: string): unknown {
  const { pathname, searchParams } = new URL(url);
  const date = searchParams.get('date') ?? '';
  const end = searchParams.get('end') ?? '';
  if (pathname === '/api/food/logs') return PROTEIN[date] ? [food(date)] : [];
  if (pathname === '/api/energy-balance/week') {
    return { days: [DAY, NEXT].filter((d) => d <= end).map(energyDay), weekly_average_in: 0, weekly_average_out: 0, weekly_net: 0 };
  }
  if (pathname === '/api/gym/streak') return STREAK;
  if (pathname === '/api/gym/sessions') return [SESSION];
  return [];
}
const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
const toMidnight = () => pass(10 * 60_000);
const has = (text: string) => findAll(tree, (p) => [p.children].flat().join('') === text).length > 0;
const protein = (grams: number) =>
  findAll(tree, (p) => typeof p.accessibilityLabel === 'string' && p.accessibilityLabel.startsWith(`Protein, ${grams} `)).length > 0;
const read = (path: string) => reads.filter((r) => r.startsWith(path));

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 23, 50) });
  jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: () => undefined });
  useFoodStore.getState().reset();
  useGymStore.getState().reset();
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

async function open(date: string) {
  act(() => useFoodStore.getState().setSelectedDate(date));
  tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <DashboardScreen />
    </SafeAreaProvider>,
  );
  await pass(1000);
}

const todayCards = () => ({
  date: [DAY, NEXT].filter((d) => has(formatWeekdayDate(fromIso(d)))),
  eaten: ['1,510', '260'].filter(has),
  gymLogged: has('Logged today'),
});

test('after midnight every card shows the new day, from new reads', async () => {
  await open(DAY);
  expect(todayCards()).toEqual({ date: [DAY], eaten: ['1,510'], gymLogged: true });
  expect(protein(32)).toBe(true);

  reads = [];
  await toMidnight();
  await pass(1000);
  expect(useFoodStore.getState().selectedDate).toBe(NEXT);
  expect(todayCards()).toEqual({ date: [NEXT], eaten: ['260'], gymLogged: false });
  expect(protein(57)).toBe(true);
  expect(read('/api/food/logs')).toEqual([`/api/food/logs?date=${NEXT}`]);
  expect(read('/api/gym/streak')).toHaveLength(1);
  expect(read('/api/energy-balance/week').every((r) => r.endsWith(`end=${NEXT}`))).toBe(true);
  expect(read('/api/gym/sessions')).toContain(`/api/gym/sessions?from=2026-11-25&to=${NEXT}`);
});

test('a past day chosen on the Food tab stays chosen, and the cards move to the new day', async () => {
  await open(PAST);
  await toMidnight();
  await pass(1000);
  expect(useFoodStore.getState().selectedDate).toBe(PAST);
  expect(todayCards()).toEqual({ date: [NEXT], eaten: ['260'], gymLogged: false });
  expect(protein(71)).toBe(false);
});
