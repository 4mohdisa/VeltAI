// Row 31: Macros detail (src/app/dashboard/nutrition.tsx) when the first food log read fails
// with nothing stored. The notice showed, but under it the day read as if the read had worked:
// "0" from food, a ring at 0, "0" grams at 0% on every macro and "No meals today". With no
// read landed those are unknown, so they show "—" and no empty copy.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import type { ReactTestRenderer } from 'react-test-renderer';

import NutritionDetailScreen from '@/app/dashboard/nutrition';
import { useFoodLog, useWeeklyMacros } from '@/lib/data';
import { addDays } from '@/lib/date/localDate';
import en from '@/lib/i18n/locales/en.json';
import { allText, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useFoodLog: jest.fn(),
  useWeeklyMacros: jest.fn(),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const WEEK = Array.from({ length: 7 }, (_, i) => ({ date: addDays('2026-12-09', i - 6), protein: 40, carbs: 60, fat: 20, fibre: 5 }));

const shows = (tree: ReactTestRenderer, text: string) => allText(tree).includes(JSON.stringify(text));
/** The BreakdownRow values of the four macros, in order. */
const macroValues = (tree: ReactTestRenderer) =>
  findAll(tree, (p) => typeof p.label === 'string' && typeof p.value === 'string' && typeof p.fraction === 'number').map((n) => n.props.value);

test('a failed first food log read shows the notice and unknown numbers, not zeros or "No meals today"', () => {
  jest.mocked(useFoodLog).mockReturnValue({ data: [], isLoading: false, error: new Error('network request failed'), refetch: jest.fn() });
  jest.mocked(useWeeklyMacros).mockReturnValue({ data: WEEK, isLoading: false, error: null, refetch: jest.fn() });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NutritionDetailScreen />
    </SafeAreaProvider>,
  );

  expect(shows(tree, en.nutrition.loadFailed)).toBe(true);
  expect(shows(tree, en.nutrition.noMealsToday)).toBe(false);
  expect(macroValues(tree)).toEqual(['—', '—', '—', '—']);
  expect(findAll(tree, (p) => p.value === '—' && p.tight === true)).toHaveLength(1);
});
