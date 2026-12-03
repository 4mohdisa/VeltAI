// PHASE4_ROWS.md row 31, hunt round 1036: the Macros detail screen titles its meal list
// "Meals today" beside today's calorie ring (useDailyMacros reads today), but the list
// itself is the Food tab's chosen day, so a past day picked there shows its meals as
// today's. nutritionMidnight.render.test.tsx pins the list following the chosen day, so
// which day is right is Isa's call: test.failing records the mismatch until then.
// useFoodLog with no date reads the Food tab's chosen day, as the real hook does.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import NutritionDetailScreen from '@/app/dashboard/nutrition';
import type { StoredMeal, WeeklyMacroDay } from '@/lib/data';
import en from '@/lib/i18n/locales/en.json';
import { findAll, renderScreen } from './helpers';

const meal = (id: string, time: string, calories: number): StoredMeal => ({
  id,
  slot: 'Breakfast',
  time,
  method: 'manual',
  calories,
  protein: 0,
  carbs: 0,
  fat: 0,
  items: [],
});
const mockToday = [meal('today', '08:10', 420)];
const mockPastDay = [meal('past', '19:30', 900)];
const MACRO = { consumed: 420, target: 2100 };
const mockWeek: WeeklyMacroDay[] = Array.from({ length: 7 }, (_, i) => ({
  date: `2026-09-${String(7 + i).padStart(2, '0')}`,
  protein: 0,
  carbs: 0,
  fat: 0,
  fibre: 0,
}));

jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useDailyMacros: () => ({ calories: MACRO, protein: MACRO, carbs: MACRO, fat: MACRO, fibre: MACRO }),
  useFoodLog: (date?: string) => ({
    data: date === jest.requireActual('@/lib/data/mappers').todayISO() ? mockToday : mockPastDay,
    isLoading: false,
    error: null,
    refetch: jest.fn(),
  }),
  useWeeklyMacros: () => ({ data: mockWeek, isLoading: false, error: null, refetch: jest.fn() }),
  useFibreConsumed: () => null,
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const line = (time: string, energy: string) => en.nutrition.mealLine.replace('{{time}}', time).replace('{{energy}}', energy);

test.failing("Meals today lists today's meals while the Food tab shows a past day", () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NutritionDetailScreen />
    </SafeAreaProvider>,
  );
  const shows = (text: string) => findAll(tree, (p) => p.children === text).length > 0;

  expect(shows(line('08:10', '420 kcal'))).toBe(true);
  expect(shows(line('19:30', '900 kcal'))).toBe(false);
});
