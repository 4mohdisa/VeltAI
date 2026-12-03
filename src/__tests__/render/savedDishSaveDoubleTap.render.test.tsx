// PHASE4_ROWS.md row 31: a saved dish's sheet (src/app/food/detail.tsx) stays mounted until
// navigation finishes, so a second tap on "Save changes" before then edits the dish once only.
// Same expo-router mock and safe-area setup as foodDetailDoubleTap.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodDetailScreen from '@/app/food/detail';
import { editSavedFood } from '@/lib/data';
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
  editSavedFood: jest.fn(),
}));

// The pad reads the home-indicator inset, so the sheet needs the root SafeAreaProvider.
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

test("a saved dish's changes are saved once for two taps in the same frame", () => {
  jest.mocked(editSavedFood).mockClear();
  openFoodDetail({ mode: 'saved', item: { id: 'sf_oats', name: 'Oats', quantityG: 250, calories: 320, protein: 28, carbs: 40, fat: 8 } });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodDetailScreen />
    </SafeAreaProvider>,
  );
  const press = buttonWithTitle(tree, en.food.saveChanges)!.props.onPress as () => void;
  act(() => {
    press();
    press();
  });
  expect(editSavedFood).toHaveBeenCalledTimes(1);
});
