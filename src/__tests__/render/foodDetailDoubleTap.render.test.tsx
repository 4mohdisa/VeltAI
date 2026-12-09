// PHASE4_ROWS.md row 31, hunt round 1033: the food detail sheet (src/app/food/detail.tsx)
// stays mounted until navigation finishes, so a second tap on its primary pill before
// then must not log a search result again, nor send a logged row's edit again.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodDetailScreen from '@/app/food/detail';
import { editFoodItem, logMeal } from '@/lib/data';
import { useFoodStore } from '@/lib/data/foodStore';
import { openFoodDetail } from '@/lib/food/detailSubject';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  usePathname: () => '/food/detail',
}));
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  logMeal: jest.fn(),
  editFoodItem: jest.fn(),
}));

// The pad reads the home-indicator inset, so the sheet needs the root SafeAreaProvider.
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

beforeEach(() => jest.clearAllMocks());

/** Renders the sheet and taps its primary pill twice in the same frame. */
function tapTwice(title: string) {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodDetailScreen />
    </SafeAreaProvider>,
  );
  const press = buttonWithTitle(tree, title)!.props.onPress as () => void;
  act(() => {
    press();
    press();
  });
}

test('a search result is logged once', () => {
  openFoodDetail({ mode: 'search', name: 'Rolled oats', kcalPer100: 380, proteinPer100: 13, carbsPer100: 60, fatPer100: 7, slot: 'Dinner' });
  tapTwice(en.addMenu.addToSlot.replace('{{slot}}', 'dinner'));
  expect(logMeal).toHaveBeenCalledTimes(1);
});

test("a logged row's edit is sent once", () => {
  const item = { id: 'row-1', name: 'Rice', quantityG: 200, calories: 400, protein: 8, carbs: 88, fat: 2, version: 'v1' };
  // The sheet opens on a row still in the day, or it shows "no longer in your log".
  const s = useFoodStore.getState();
  s.reset();
  s.setDayMeals(s.selectedDate, [
    { id: 'm1', slot: 'Lunch', time: '12:30', method: 'manual', calories: 400, protein: 8, carbs: 88, fat: 2, items: [item] },
  ]);
  openFoodDetail({ mode: 'logged', item, slot: 'Lunch' });
  tapTwice(en.food.saveChanges);
  expect(editFoodItem).toHaveBeenCalledTimes(1);
});
