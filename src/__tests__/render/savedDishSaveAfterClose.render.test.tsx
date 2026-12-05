// PHASE4_ROWS.md row 31, round 1577: a saved dish's "Save changes" (src/app/food/detail.tsx)
// waits on editSavedFood. Closing the sheet during that wait already went back once, so the
// save landing afterwards must not go back a second time and pop the screen under it.
// Same expo-router mock and safe-area setup as savedDishSaveDoubleTap.render.test.tsx.
import { router } from 'expo-router';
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

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

beforeEach(() => {
  jest.mocked(router.back).mockClear();
});

test('a dish save that lands after the sheet closed does not go back again', async () => {
  let land: () => void = () => {};
  jest.mocked(editSavedFood).mockImplementation(() => new Promise<void>((resolve) => (land = resolve)));
  openFoodDetail({ mode: 'saved', item: { id: 'sf_oats', name: 'Oats', quantityG: 250, calories: 320, protein: 28, carbs: 40, fat: 8 } });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodDetailScreen />
    </SafeAreaProvider>,
  );
  act(() => {
    (buttonWithTitle(tree, en.food.saveChanges)!.props.onPress as () => void)();
  });
  act(() => tree.unmount());
  expect(router.back).toHaveBeenCalledTimes(0);
  await act(async () => land());
  expect(router.back).toHaveBeenCalledTimes(0);
});
