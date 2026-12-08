// Macros detail (src/app/dashboard/nutrition.tsx), a meal row under Meals today. Row 31
// round 289: it pushed the Food tab on every tap, so a double tap opened it twice. It now
// pushes once per visit.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import NutritionDetailScreen from '@/app/dashboard/nutrition';
import type { StoredMeal, WeeklyMacroDay } from '@/lib/data';
import { act, findAll, renderScreen } from './helpers';

const mockMeals: StoredMeal[] = [
  { id: 'm1', slot: 'Breakfast', time: '08:10', method: 'manual', calories: 420, protein: 0, carbs: 0, fat: 0, items: [] },
];
const mockMacro = { consumed: 420, target: 2100 };
const mockWeek: WeeklyMacroDay[] = Array.from({ length: 7 }, (_, i) => ({
  date: `2026-09-${String(7 + i).padStart(2, '0')}`,
  protein: 0,
  carbs: 0,
  fat: 0,
  fibre: 0,
}));

jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useDailyMacros: () => ({ calories: mockMacro, protein: mockMacro, carbs: mockMacro, fat: mockMacro, fibre: mockMacro }),
  useFoodLog: () => ({ data: mockMeals, isLoading: false, error: null, refetch: jest.fn() }),
  useWeeklyMacros: () => ({ data: mockWeek, isLoading: false, error: null, refetch: jest.fn() }),
  useFibreConsumed: () => null,
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

test('a double tap on a meal row opens the Food tab once', async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NutritionDetailScreen />
    </SafeAreaProvider>,
  );
  // The row's own press handler: the outermost node labelled with the meal's energy.
  const [row] = findAll(
    tree,
    (p) => typeof p.accessibilityLabel === 'string' && p.accessibilityLabel.endsWith('420 kcal') && typeof p.onPress === 'function',
  );
  expect(row).toBeDefined();
  await act(async () => {
    row.props.onPress();
    row.props.onPress();
  });
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/(tabs)/food');
});
