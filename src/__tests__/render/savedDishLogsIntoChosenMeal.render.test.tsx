// PHASE4_ROWS.md row 31: a saved dish opened from My dishes for a chosen meal (the food
// log's per-meal "+", ?slot=Dinner) logs into that meal from its detail sheet
// (src/app/food/detail.tsx), as the list's one-tap add already did. Before, the sheet
// offered the meal for the time of day, so "Add to …" logged the dish into the wrong meal.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodDetailScreen from '@/app/food/detail';
import SavedFoodsScreen from '@/app/food/saved';
import { logMeal } from '@/lib/data';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({ slot: 'Dinner' }),
  useFocusEffect: (cb: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(cb, [cb]),
  usePathname: () => '/food/saved',
}));
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useSavedFoods: () => ({
    data: [{ id: 'sf_oats', name: 'Oats', servingG: 250, calories: 320, protein: 28, carbs: 40, fat: 8 }],
    isLoading: false,
    error: null,
    refetch: jest.fn(),
  }),
  logMeal: jest.fn(),
  slotForNow: () => 'Breakfast',
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

afterEach(unmountAll);

test('a saved dish opened for dinner logs into dinner from its sheet', () => {
  const list = renderScreen(<SavedFoodsScreen />);
  const openDish = findAll(list, (p) => p.accessibilityLabel === 'Edit Oats' && typeof p.onPress === 'function')[0];
  act(() => (openDish.props.onPress as () => void)());

  const sheet = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodDetailScreen />
    </SafeAreaProvider>,
  );
  const addToDinner = buttonWithTitle(sheet, en.addMenu.addToSlot.replace('{{slot}}', en.addMenu.dinner.toLowerCase()));
  act(() => (addToDinner!.props.onPress as () => void)());

  expect(logMeal).toHaveBeenCalledTimes(1);
  expect(jest.mocked(logMeal).mock.calls[0][0]).toBe('Dinner');
});
