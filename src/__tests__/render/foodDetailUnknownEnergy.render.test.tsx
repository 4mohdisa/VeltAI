// PHASE4_ROWS.md row 31: the food detail sheet (src/app/food/detail.tsx) for a search hit whose
// source has no energy figure. The sheet showed the energy as a dash but its add still logged the
// food, writing 0 kcal nobody measured. Now the add is off, with a line saying why, until an energy
// figure is typed; a food with a known figure logs as before. logMeal and slotForNow are mocked.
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

function sheet(kcalPer100: number | null) {
  // Macros known, so only the energy figure decides (unknown macros: foodDetailUnknownMacros).
  openFoodDetail({ mode: 'search', name: 'Mystery tea', kcalPer100, proteinPer100: 0.2, carbsPer100: 0.4, fatPer100: 0.1 });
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

test('unknown energy: a dash, the reason, and the add is off and writes nothing', () => {
  const { add, shows } = sheet(null);

  expect(shows('–')).toBe(true);
  expect(shows(en.food.energyUnknownHint)).toBe(true);
  expect(add.props.disabled).toBe(true);
  act(() => (add.props.onPress as () => void)());
  expect(logMeal).not.toHaveBeenCalled();
});

test('known energy: the add is on and logs the figure', () => {
  const { add, shows } = sheet(130);

  expect(shows(en.food.energyUnknownHint)).toBe(false);
  expect(add.props.disabled).toBeFalsy();
  act(() => (add.props.onPress as () => void)());
  expect(logMeal).toHaveBeenCalledWith('Lunch', expect.objectContaining({ name: 'Mystery tea', calories: 130 }), 'manual');
});
