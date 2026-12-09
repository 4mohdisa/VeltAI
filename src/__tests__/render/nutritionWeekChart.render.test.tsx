// Row 31: Macros detail (src/app/dashboard/nutrition.tsx). The footnote under the week chart
// showed today's percent of each target, under bars that show the week's grams. It now shows
// each macro's share of the grams the bars show. A week with nothing logged has no share, and
// a week whose foods carry no fibre shows a dash for fibre, not 0%. The four shares sum to 100.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import NutritionDetailScreen from '@/app/dashboard/nutrition';
import { useFoodLog, useWeeklyMacros } from '@/lib/data';
import { addDays } from '@/lib/date/localDate';
import { allText, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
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

type Grams = { protein: number; carbs: number; fat: number; fibre: number };

/** The footnote the screen shows for a week of seven days with these grams each. Today has no food. */
function footnote(day: Grams): string {
  const week = Array.from({ length: 7 }, (_, i) => ({ date: addDays('2026-12-09', i - 6), ...day }));
  jest.mocked(useFoodLog).mockReturnValue({ data: [], isLoading: false, error: null, refetch: jest.fn() });
  jest.mocked(useWeeklyMacros).mockReturnValue({ data: week, isLoading: false, error: null, refetch: jest.fn() });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NutritionDetailScreen />
    </SafeAreaProvider>,
  );
  return /"(Protein [^"]*Fibre [^"]*)"/.exec(allText(tree))![1];
}

test.each([
  ['the share of the week\'s grams', { protein: 50, carbs: 100, fat: 30, fibre: 20 }, 'Protein 25% · Carbs 50% · Fat 15% · Fibre 10%'],
  ['a dash for fibre no food carried', { protein: 50, carbs: 100, fat: 50, fibre: 0 }, 'Protein 25% · Carbs 50% · Fat 25% · Fibre —'],
  ['dashes for a week with nothing logged', { protein: 0, carbs: 0, fat: 0, fibre: 0 }, 'Protein — · Carbs — · Fat — · Fibre —'],
])('the week chart footnote shows %s, not today\'s percent of target', (_, day, expected) => {
  expect(footnote(day)).toBe(expected);
});

// Each share rounded on its own: 12.4, 12.4, 12.4 and 62.8 gave 12 + 12 + 12 + 63 = 99, and
// 12.6, 12.6, 12.6 and 62.2 gave 13 + 13 + 13 + 62 = 101.
test.each([
  ['99', { protein: 31, carbs: 31, fat: 31, fibre: 157 }, 'Protein 13% · Carbs 12% · Fat 12% · Fibre 63%'],
  ['101', { protein: 63, carbs: 63, fat: 63, fibre: 311 }, 'Protein 13% · Carbs 13% · Fat 12% · Fibre 62%'],
])('shares that each rounded alone add to %s add to 100 in the footnote', (_, day, expected) => {
  const shown = footnote(day);
  const percents = [...shown.matchAll(/(\d+)%/g)].map((m) => Number(m[1]));
  expect(percents).toHaveLength(4);
  expect(percents.reduce((sum, p) => sum + p, 0)).toBe(100);
  expect(shown).toBe(expected);
});
