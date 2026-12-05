// PHASE4_ROWS.md row 31: the Food tab left open past midnight shows the new day, unless
// the user was looking at a past one. Mounts the real Food tab, store and API client
// with a fake clock and timers; fetch and AppState are mocked.
import { AppState } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodLogScreen from '@/app/(tabs)/food';
import { useFoodStore } from '@/lib/data/foodStore';
import { addDays, fromIso } from '@/lib/date/localDate';
import { formatWeekdayDate } from '@/lib/formatting';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonList: () => null }));

const DAY = '2026-11-30';
const NEXT = '2026-12-01';
const PAST = '2026-11-27';
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const row = (date: string, food_name: string) => ({
  id: `88888888-8888-4888-8888-${date.replace(/-/g, '').padStart(12, '0')}`,
  user_id: 'u1',
  date,
  meal_type: 'Lunch',
  food_name,
  quantity: 100,
  unit: 'g',
  calories: 480,
  protein: 32,
  carbs: 46,
  fat: 16,
  fibre: 5,
  source: 'manual',
  status: 'confirmed',
  created_at: `${date}T02:00:00Z`,
});

type Tree = ReturnType<typeof renderScreen>;
let rows: ReturnType<typeof row>[];
let reads: string[];
let toForeground: () => Promise<void>;
let tree: Tree;

const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
/** The Food tab's list holds its header in props, so text is read from the nodes. */
const has = (text: string) => findAll(tree, (p) => [p.children, p.title, p.message].some((v) => [v].flat().join('') === text)).length > 0;
const shows = (date: string) => has(formatWeekdayDate(fromIso(date)));
const todayChip = () =>
  findAll(tree, (p) => typeof p.accessibilityLabel === 'string' && p.accessibilityLabel.endsWith(en.gymCalendar.todaySuffix))[0]?.props
    .accessibilityLabel;

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 23, 50) });
  useFoodStore.getState().reset();
  rows = [row(DAY, 'Tuna sandwich'), row(PAST, 'Lentil soup')];
  reads = [];
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async (url: string) => {
    const date = new URL(url).searchParams.get('date');
    if (url.includes('/api/food/logs') && date) reads.push(date);
    return { ok: true, status: 200, json: async () => ({ data: date ? rows.filter((r) => r.date === date) : [], error: null }) };
  });
  const listen = jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: () => undefined });
  toForeground = () =>
    act(async () => {
      listen.mock.calls.forEach(([, onChange]) => onChange('active'));
      await jest.advanceTimersByTimeAsync(0);
    });
});
afterEach(() => {
  act(() => tree.unmount());
  jest.restoreAllMocks();
  jest.useRealTimers();
});

async function open(date = DAY) {
  act(() => useFoodStore.getState().setSelectedDate(date));
  tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodLogScreen />
    </SafeAreaProvider>,
  );
  await pass(10);
}
const expectNewEmptyDay = () => {
  expect(reads.filter((d) => d === NEXT)).toHaveLength(1);
  expect([shows(NEXT), shows(DAY), has('Tuna sandwich'), has('480')]).toEqual([true, false, false, false]);
  expect([has(en.foodLog.noMealsTitle), has(en.foodLog.noMealsMessage)]).toEqual([true, true]);
  expect(todayChip()).toContain(formatWeekdayDate(fromIso(NEXT)));
};

test('open at midnight: the new day is read and its empty state shown', async () => {
  await open();
  expect([shows(DAY), has('Tuna sandwich'), has('480'), reads]).toEqual([true, true, true, [DAY]]);
  await pass(10 * 60_000);
  expectNewEmptyDay();
});

test('back from the background after midnight: the new day is read and its empty state shown', async () => {
  await open();
  jest.setSystemTime(new Date(2026, 11, 1, 7, 0));
  await toForeground();
  expectNewEmptyDay();
});

test('the new day already has food: its rows and totals are shown', async () => {
  rows.push({ ...row(NEXT, 'Porridge'), calories: 310 });
  await open();
  await pass(10 * 60_000);
  expect([has('Porridge'), has('310'), has('Tuna sandwich'), has(en.foodLog.noMealsTitle)]).toEqual([true, true, false, false]);
});

test.each([
  ['the timer', () => pass(10 * 60_000)],
  [
    'a return to the foreground',
    () => {
      jest.setSystemTime(new Date(2026, 11, 1, 7, 0));
      return toForeground();
    },
  ],
])('a past day stays after midnight by %s', async (_how, afterMidnight) => {
  await open(PAST);
  await afterMidnight();
  expect([useFoodStore.getState().selectedDate, shows(PAST), has('Lentil soup')]).toEqual([PAST, true, true]);
  expect(reads).toEqual([PAST]);
});

test('the day that was today, picked again after midnight, is a past day and stays at the next one', async () => {
  rows = [];
  await open();
  await pass(10 * 60_000);
  act(() => useFoodStore.getState().setSelectedDate(DAY));
  await pass(10);
  expect(has(en.foodLog.noMealsPastMessage)).toBe(true);
  await pass(24 * 3_600_000);
  expect(useFoodStore.getState().selectedDate).toBe(DAY);
  expect(todayChip()).toContain(formatWeekdayDate(fromIso(addDays(DAY, 2))));
});
