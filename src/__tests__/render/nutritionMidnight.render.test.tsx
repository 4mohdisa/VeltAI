/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide", "customExportConditions": ["require", "react-native"]}
 */
// PHASE4_ROWS.md row 31: the Nutrition screen left open past midnight shows the new day,
// unless the user was looking at a past one. Mounts the real screen, store and API client
// with a fake clock and timers, in Adelaide; fetch and AppState are mocked.
import { AppState } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import NutritionDetailScreen from '@/app/dashboard/nutrition';
import { dayMonth } from '@/lib/data/energyRange';
import { useFoodStore } from '@/lib/data/foodStore';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, findAll, renderScreen } from './helpers';

jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));

const DAY = '2026-11-30';
const NEXT = '2026-12-01';
const PAST = '2026-11-27';
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const row = (date: string, meal_type: string, calories: number) => ({
  id: `99999999-9999-4999-8999-${date.replace(/-/g, '').padStart(12, '0')}`,
  user_id: 'u1',
  date,
  meal_type,
  food_name: 'Pasta',
  quantity: 100,
  unit: 'g',
  calories,
  protein: 32,
  carbs: 46,
  fat: 16,
  fibre: 5,
  source: 'manual',
  status: 'confirmed',
  created_at: `${date}T02:00:00Z`,
});
const ROWS = [row(DAY, 'Lunch', 480), row(PAST, 'Dinner', 620)];

let reads: string[];
let tree: ReturnType<typeof renderScreen>;

const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
const toMidnight = () => pass(10 * 60_000);
const labels = () => findAll(tree, (p) => typeof p.accessibilityLabel === 'string').map((n) => n.props.accessibilityLabel as string);
const isMeal = (slot: string) => labels().some((l) => l.startsWith(`${slot}, `));
const caloriesToday = (kcal: number) => labels().some((l) => l.startsWith(`Calories today. ${kcal} kcal of`));
const weekShown = (from: string, to: string) =>
  labels().includes(en.nutrition.weekMacrosSummary.replace('{{from}}', dayMonth(from)).replace('{{to}}', dayMonth(to)));

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 23, 50) });
  jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: () => undefined });
  useFoodStore.getState().reset();
  reads = [];
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async (url: string) => {
    const date = new URL(url).searchParams.get('date');
    if (date) reads.push(date);
    return { ok: true, status: 200, json: async () => ({ data: ROWS.filter((r) => r.date === date), error: null }) };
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
      <NutritionDetailScreen />
    </SafeAreaProvider>,
  );
  await pass(10);
}

test('viewing today: at midnight the new day is read and shown, and the week ends on it', async () => {
  await open(DAY);
  expect([isMeal('Lunch'), caloriesToday(480), weekShown('2026-11-24', DAY)]).toEqual([true, true, true]);
  expect(reads).not.toContain(NEXT);

  await toMidnight();
  expect(useFoodStore.getState().selectedDate).toBe(NEXT);
  expect([isMeal('Lunch'), caloriesToday(480), caloriesToday(0)]).toEqual([false, false, true]);
  expect(allText(tree)).toContain(en.nutrition.noMealsToday);
  expect(reads).toContain(NEXT);
  expect(weekShown('2026-11-25', NEXT)).toBe(true);
});

test('viewing a past day: it stays after midnight', async () => {
  await open(PAST);
  expect(isMeal('Dinner')).toBe(true);

  await toMidnight();
  expect(useFoodStore.getState().selectedDate).toBe(PAST);
  expect(isMeal('Dinner')).toBe(true);
  expect(weekShown('2026-11-25', NEXT)).toBe(true);
});
