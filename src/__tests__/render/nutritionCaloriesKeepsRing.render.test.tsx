// Row 31: Macros detail (src/app/dashboard/nutrition.tsx). A food log read again over meals
// already held used to swap the "Calories today" ring for a skeleton until the read ended.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import type { ReactTestRenderer } from 'react-test-renderer';

import NutritionDetailScreen from '@/app/dashboard/nutrition';
import { useFoodLog, useWeeklyMacros } from '@/lib/data';
import type { StoredMeal } from '@/lib/data/foodStore';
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

const MEAL: StoredMeal = {
  id: 'meal-1',
  slot: 'Lunch',
  time: '12:30',
  method: 'manual',
  calories: 420,
  protein: 30,
  carbs: 40,
  fat: 12,
  items: [{ id: 'item-1', name: 'Tuna sandwich', quantityG: 200, calories: 420, protein: 30, carbs: 40, fat: 12 }],
};

const WEEK = Array.from({ length: 7 }, (_, i) => ({ date: addDays('2026-12-09', i - 6), protein: 40, carbs: 60, fat: 20, fibre: 5 }));

const foodRead = (isLoading: boolean, data: StoredMeal[]) => ({ data, isLoading, error: null, refetch: jest.fn() });

const screen = () => (
  <SafeAreaProvider initialMetrics={METRICS}>
    <NutritionDetailScreen />
  </SafeAreaProvider>
);

// The ring is the one node given consumed, target and energyUnit together.
const ring = (tree: ReactTestRenderer) =>
  findAll(tree, (p) => typeof p.consumed === 'number' && typeof p.target === 'number' && typeof p.energyUnit === 'string');
const skeletons = (tree: ReactTestRenderer) => findAll(tree, (p) => p.testID === 'skeleton');

beforeEach(() => {
  jest.mocked(useWeeklyMacros).mockReturnValue({ data: WEEK, isLoading: false, error: null, refetch: jest.fn() });
});

test('a food log read again with meals held keeps the calorie ring on screen', () => {
  jest.mocked(useFoodLog).mockReturnValue(foodRead(false, [MEAL]));
  const tree = renderScreen(screen());
  expect(ring(tree).length).toBeGreaterThan(0);

  jest.mocked(useFoodLog).mockReturnValue(foodRead(true, [MEAL]));
  act(() => tree.update(screen()));
  // Was 0: the skeleton stood in for the ring until the read ended.
  expect(ring(tree).length).toBeGreaterThan(0);
});

test('a first read with no meals shows the skeleton and no calorie ring', () => {
  jest.mocked(useFoodLog).mockReturnValue(foodRead(true, []));
  const tree = renderScreen(screen());
  expect(ring(tree)).toHaveLength(0);
  expect(skeletons(tree).length).toBeGreaterThan(0);
});
