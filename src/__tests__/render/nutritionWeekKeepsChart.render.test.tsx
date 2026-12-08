// Row 31: Macros detail (src/app/dashboard/nutrition.tsx). The week chart comes from the week read,
// not the food log. A food log read again, or a week read again, used to swap a chart already
// on screen for a skeleton until the read ended.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import type { ReactTestRenderer } from 'react-test-renderer';

import NutritionDetailScreen from '@/app/dashboard/nutrition';
import { useFoodLog, useWeeklyMacros } from '@/lib/data';
import { addDays } from '@/lib/date/localDate';
import { act, findAll, renderScreen } from './helpers';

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

const foodRead = (isLoading: boolean) => ({ data: [], isLoading, error: null, refetch: jest.fn() });
const weekRead = (isLoading: boolean) => ({ data: WEEK, isLoading, error: null, refetch: jest.fn() });

const screen = () => (
  <SafeAreaProvider initialMetrics={METRICS}>
    <NutritionDetailScreen />
  </SafeAreaProvider>
);

const weekChart = (tree: ReactTestRenderer) => findAll(tree, (p) => Array.isArray(p.cols));
const skeletons = (tree: ReactTestRenderer) => findAll(tree, (p) => p.testID === 'skeleton');

test('a food log read again keeps the week chart already on screen', () => {
  jest.mocked(useFoodLog).mockReturnValue(foodRead(false));
  jest.mocked(useWeeklyMacros).mockReturnValue(weekRead(false));
  const tree = renderScreen(screen());
  expect(weekChart(tree).length).toBeGreaterThan(0);

  jest.mocked(useFoodLog).mockReturnValue(foodRead(true));
  act(() => tree.update(screen()));
  // Was 0: the food log read swapped the week chart for a skeleton.
  expect(weekChart(tree).length).toBeGreaterThan(0);
});

test('a week read again keeps the week chart already on screen', () => {
  jest.mocked(useFoodLog).mockReturnValue(foodRead(false));
  jest.mocked(useWeeklyMacros).mockReturnValue(weekRead(false));
  const tree = renderScreen(screen());
  expect(weekChart(tree).length).toBeGreaterThan(0);

  jest.mocked(useWeeklyMacros).mockReturnValue(weekRead(true));
  act(() => tree.update(screen()));
  expect(weekChart(tree).length).toBeGreaterThan(0);
});

test('a first week read with nothing settled shows the skeleton, not the chart', () => {
  jest.mocked(useFoodLog).mockReturnValue(foodRead(false));
  jest.mocked(useWeeklyMacros).mockReturnValue(weekRead(true));
  const tree = renderScreen(screen());
  expect(weekChart(tree)).toHaveLength(0);
  expect(skeletons(tree).length).toBeGreaterThan(0);
});
