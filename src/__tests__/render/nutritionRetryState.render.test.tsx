// Row 31: Macros detail (src/app/dashboard/nutrition.tsx). Retry on either load-failed notice
// read again with the notice and its Retry left as they were, so nothing said a read was
// running and a second failure looked as if the tap did nothing. While Retry reads, the food
// log notice now leaves (meals held stay on screen) and the failed week shows its skeleton;
// a second failure brings each notice back, and a success clears it.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import type { ReactTestRenderer } from 'react-test-renderer';

import NutritionDetailScreen from '@/app/dashboard/nutrition';
import { useFoodLog, useWeeklyMacros } from '@/lib/data';
import { addDays } from '@/lib/date/localDate';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => jest.requireActual('react').createElement('Skeleton', { testID: 'skeleton' }),
}));
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useFoodLog: jest.fn(),
  useWeeklyMacros: jest.fn(),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const WEEK = Array.from({ length: 7 }, (_, i) => ({
  date: addDays('2026-12-09', i - 6),
  protein: 40 + i,
  carbs: 60,
  fat: 20,
  fibre: 5,
}));
const MEAL = { id: 'm1', slot: 'Breakfast', time: '08:10', method: 'manual', calories: 420, protein: 28, carbs: 45, fat: 12, items: [] };
const DOWN = new Error('network request failed');

type Read = { isLoading: boolean; failed: boolean };
const foodRead = ({ isLoading, failed }: Read) =>
  ({ data: [MEAL], isLoading, error: failed ? DOWN : null, refetch: jest.fn() }) as ReturnType<typeof useFoodLog>;
const weekRead = ({ isLoading, failed }: Read) => ({ data: WEEK, isLoading, error: failed ? DOWN : null, refetch: jest.fn() });

const FINE = { isLoading: false, failed: false };
const FAILED = { isLoading: false, failed: true };
const RETRYING = { isLoading: true, failed: true };

const screen = () => (
  <SafeAreaProvider initialMetrics={METRICS}>
    <NutritionDetailScreen />
  </SafeAreaProvider>
);

const shows = (tree: ReactTestRenderer, message: string) => allText(tree).includes(JSON.stringify(message));
const weekChart = (tree: ReactTestRenderer) => findAll(tree, (p) => Array.isArray(p.cols)).length > 0;
const skeletons = (tree: ReactTestRenderer) => findAll(tree, (p) => p.testID === 'skeleton').length;
const mealRows = (tree: ReactTestRenderer) =>
  findAll(tree, (p) => typeof p.accessibilityLabel === 'string' && p.accessibilityLabel.startsWith('Breakfast')).length;

function open(food: Read, week: Read) {
  jest.mocked(useFoodLog).mockReturnValue(foodRead(food));
  jest.mocked(useWeeklyMacros).mockReturnValue(weekRead(week));
  const tree = renderScreen(screen());
  const become = (nextFood: Read, nextWeek: Read) => {
    jest.mocked(useFoodLog).mockReturnValue(foodRead(nextFood));
    jest.mocked(useWeeklyMacros).mockReturnValue(weekRead(nextWeek));
    act(() => tree.update(screen()));
  };
  return { tree, become };
}

test('food log Retry: the notice leaves while it reads with the meals kept, returns on a second failure, and a success clears it', () => {
  const { tree, become } = open(FAILED, FINE);
  expect(shows(tree, en.nutrition.loadFailed)).toBe(true);
  expect(mealRows(tree)).toBeGreaterThan(0);

  become(RETRYING, FINE);
  expect(shows(tree, en.nutrition.loadFailed)).toBe(false);
  expect(mealRows(tree)).toBeGreaterThan(0);
  expect(skeletons(tree)).toBe(0);

  become(FAILED, FINE);
  expect(shows(tree, en.nutrition.loadFailed)).toBe(true);

  become(FINE, FINE);
  expect(shows(tree, en.nutrition.loadFailed)).toBe(false);
});

test('week Retry: the skeleton shows while it reads, the notice returns on a second failure, and a success shows the chart', () => {
  const { tree, become } = open(FINE, FAILED);
  expect(shows(tree, en.dashboard.weekMacrosLoadFailed)).toBe(true);
  expect(skeletons(tree)).toBe(0);

  become(FINE, RETRYING);
  expect(shows(tree, en.dashboard.weekMacrosLoadFailed)).toBe(false);
  expect(skeletons(tree)).toBe(1);
  expect(weekChart(tree)).toBe(false);

  become(FINE, FAILED);
  expect(shows(tree, en.dashboard.weekMacrosLoadFailed)).toBe(true);
  expect(skeletons(tree)).toBe(0);

  become(FINE, FINE);
  expect(shows(tree, en.dashboard.weekMacrosLoadFailed)).toBe(false);
  expect(weekChart(tree)).toBe(true);
});
