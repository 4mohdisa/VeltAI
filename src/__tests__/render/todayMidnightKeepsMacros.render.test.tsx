/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide", "customExportConditions": ["require", "react-native"]}
 */
// PHASE4_ROWS.md row 31: Today (src/app/(tabs)/index.tsx) open past midnight. The food
// store moves to the new day before that day's read lands, and the macro rows used to
// show it (zeros) during the read. They keep the last read's values until it lands.
// Mounts the real screen, stores and API client with a fake clock, in Adelaide.
import { AppState } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import DashboardScreen from '@/app/(tabs)/index';
import { useFoodStore } from '@/lib/data/foodStore';
import { useGymStore } from '@/lib/data/gymStore';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/components/ai', () => ({ MorningBriefCard: () => null }));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonCard: () => null }));
jest.mock('@/components/display/StreakFlame', () => ({ StreakFlame: () => null }));

const DAY = '2026-11-30';
const NEXT = '2026-12-01';
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const FOOD = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-000020261130',
  user_id: 'u1',
  date: DAY,
  meal_type: 'Lunch',
  food_name: 'Pasta',
  quantity: 100,
  unit: 'g',
  calories: 480,
  protein: 32,
  carbs: 46,
  fat: 16,
  fibre: 5,
  source: 'manual',
  status: 'confirmed',
  created_at: `${DAY}T02:00:00Z`,
};

/** The new day's food read never lands while this is true. */
let nextFoodHangs: boolean;
let tree: ReturnType<typeof renderScreen>;

function answer(url: string): unknown {
  const { pathname, searchParams } = new URL(url);
  if (pathname === '/api/food/logs') return searchParams.get('date') === DAY ? [FOOD] : [];
  if (pathname === '/api/gym/streak') {
    return { current_streak: 3, longest_streak: 3, total_days: 3, last_gym_date: DAY, freeze_used: false, last_freeze_date: null };
  }
  if (pathname === '/api/energy-balance/week') return { days: [], weekly_average_in: 0, weekly_average_out: 0, weekly_net: 0 };
  return [];
}

const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
const screen = () => (
  <SafeAreaProvider initialMetrics={METRICS}>
    <DashboardScreen />
  </SafeAreaProvider>
);
/** The consumed figure on each macro row, protein first. */
const shownMacros = () => findAll(tree, (p) => Array.isArray(p.rows)).map((n) => (n.props.rows as { consumed: number | null }[]).map((r) => r.consumed));
const proteinLabel = (grams: number) =>
  findAll(tree, (p) => typeof p.accessibilityLabel === 'string' && p.accessibilityLabel.startsWith(`Protein, ${grams} `)).length > 0;
const macroSkeleton = () => findAll(tree, (p) => p.height === 168 && p.width === '100%').length > 0;

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 23, 50) });
  jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: () => undefined });
  useFoodStore.getState().reset();
  useGymStore.getState().reset();
  nextFoodHangs = true;
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string) => {
    const { pathname, searchParams } = new URL(url);
    if (nextFoodHangs && pathname === '/api/food/logs' && searchParams.get('date') === NEXT) return new Promise(() => undefined);
    return Promise.resolve({ ok: true, status: 200, json: async () => ({ data: answer(url), error: null }) });
  });
});
afterEach(() => {
  act(() => tree.unmount());
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('past midnight the macro rows keep the last read while the new day reads', async () => {
  tree = renderScreen(screen());
  await pass(1000);
  expect(shownMacros()).toEqual([[32, 46, 16, 5]]);

  await pass(10 * 60_000); // midnight: the store moves to the new day, its read is in flight
  act(() => tree.update(screen())); // a fresh element, so React does not skip the render
  await pass(1000);
  expect(useFoodStore.getState().selectedDate).toBe(NEXT);
  // Was [[0, 0, 0, null]]: the new day's empty store stood in for the read.
  expect(shownMacros()).toEqual([[32, 46, 16, 5]]);
  expect(proteinLabel(32)).toBe(true);
  expect(proteinLabel(0)).toBe(false);
  expect(macroSkeleton()).toBe(false);
});

test('once the new day reads, its own macros replace the held ones', async () => {
  tree = renderScreen(screen());
  await pass(1000);
  nextFoodHangs = false;
  await pass(10 * 60_000);
  await pass(1000);
  expect(shownMacros()).toEqual([[0, 0, 0, null]]);
});

test('with nothing held, a first read still shows the skeleton', async () => {
  jest.setSystemTime(new Date(2026, 11, 1, 9, 0));
  tree = renderScreen(screen());
  await pass(1000);
  expect(macroSkeleton()).toBe(true);
  expect(shownMacros()).toEqual([]);
});
