// PHASE4_ROWS.md row 31, hunt round 1050: the logged-food sheet (src/app/food/detail.tsx)
// stays open after "Save to my dishes", so that pill saves its food as one dish: two taps
// in the same frame, or another tap once the save has gone through, add nothing more.
// The real saveFood runs; only the server create is held, mocked the way
// customFood.limits.render.test.tsx mocks it.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodDetailScreen from '@/app/food/detail';
import { useFoodStore } from '@/lib/data/foodStore';
import { openFoodDetail } from '@/lib/food/detailSubject';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, renderScreen } from './helpers';

const mockCreateSaved = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ...jest.requireActual('@/lib/api').api,
    savedFoods: { create: (...args: unknown[]) => mockCreateSaved(...args) },
  },
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  usePathname: () => '/food/detail',
}));

// The pad reads the home-indicator inset, so the sheet needs the root SafeAreaProvider.
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

test('"Save to my dishes" saves the logged food once', async () => {
  let answer: (row: { id: string }) => void = () => undefined;
  // A second save, if one got through, would be answered at once and only counted.
  mockCreateSaved.mockResolvedValue({ id: 'srv-2' }).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  const item = { id: 'row-1', name: 'Rice', quantityG: 200, calories: 400, protein: 8, carbs: 88, fat: 2, version: 'v1' };
  // The sheet opens on a row still in the day, or it shows "no longer in your log".
  const s = useFoodStore.getState();
  s.reset();
  s.setDayMeals(s.selectedDate, [
    { id: 'm1', slot: 'Lunch', time: '12:30', method: 'manual', calories: 400, protein: 8, carbs: 88, fat: 2, items: [item] },
  ]);
  const dishesBefore = useFoodStore.getState().savedFoods.length;
  openFoodDetail({ mode: 'logged', item, slot: 'Lunch' });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodDetailScreen />
    </SafeAreaProvider>,
  );
  const press = () => (buttonWithTitle(tree, en.food.saveToDishes)!.props.onPress as () => void)();

  act(() => {
    press();
    press();
  });
  expect(mockCreateSaved).toHaveBeenCalledTimes(1);

  await act(async () => answer({ id: 'srv-1' }));
  act(press);
  expect(mockCreateSaved).toHaveBeenCalledTimes(1);
  expect(useFoodStore.getState().savedFoods).toHaveLength(dishesBefore + 1);
});
