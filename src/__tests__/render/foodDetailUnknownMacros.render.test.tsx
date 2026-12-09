// PHASE4_ROWS.md row 42: the food detail sheet (src/app/food/detail.tsx) for a search hit whose
// source has no protein, carbs or fat figure. The sheet showed the figure as a dash but its add
// still logged the food, writing 0 g nobody measured. Now the add is off, with the hint the Food
// tab's one-tap add shows, until the figure is typed; all four known log as before. Energy is
// covered in foodDetailUnknownEnergy.render.test.tsx. logMeal and slotForNow are mocked. All
// figures are made up.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodDetailScreen from '@/app/food/detail';
import { logMeal } from '@/lib/data';
import { openFoodDetail } from '@/lib/food/detailSubject';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  slotForNow: () => 'Lunch',
  logMeal: jest.fn(),
}));

// The pad reads the home-indicator inset, so the sheet needs the root SafeAreaProvider.
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const ADD = en.addMenu.addToSlot.replace('{{slot}}', 'lunch');
const KNOWN = { kcalPer100: 412.6, proteinPer100: 21.04, carbsPer100: 48.96, fatPer100: 13.36 };

function sheet(per100: Partial<Record<keyof typeof KNOWN, number | null>>) {
  openFoodDetail({ mode: 'search', name: 'Test bar', ...KNOWN, ...per100 });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodDetailScreen />
    </SafeAreaProvider>,
  );
  const add = findAll(tree, (p) => p.title === ADD && typeof p.onPress === 'function')[0];
  const shows = (text: string) => findAll(tree, (p) => [p.children].flat().includes(text)).length > 0;
  return { add, shows };
}

beforeEach(() => jest.mocked(logMeal).mockClear());

test.each(['proteinPer100', 'carbsPer100', 'fatPer100'] as const)('unknown %s: the hint shows, and the add is off and writes nothing', (key) => {
  const { add, shows } = sheet({ [key]: null });

  expect(shows(en.food.macrosUnknownHint)).toBe(true);
  expect(add.props.disabled).toBe(true);
  act(() => (add.props.onPress as () => void)());
  expect(logMeal).not.toHaveBeenCalled();
});

test('all four known: no hint, and the add logs the same numbers as before', () => {
  const { add, shows } = sheet(KNOWN);

  expect(shows(en.food.macrosUnknownHint)).toBe(false);
  expect(add.props.disabled).toBeFalsy();
  act(() => (add.props.onPress as () => void)());
  expect(logMeal).toHaveBeenCalledWith(
    'Lunch',
    expect.objectContaining({ name: 'Test bar', quantityG: 100, calories: 413, protein: 21, carbs: 49, fat: 13.4 }),
    'manual',
  );
});
