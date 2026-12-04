// Row 31, round 1376: every way out of the food detail sheet (src/app/food/detail.tsx),
// its close, Delete on a logged food and Remove on a saved dish, goes back to the
// screen behind it, or to the Food tab when it was opened with nothing behind it,
// where it used to stay put. Mounts the real screen; the two writes are mocked.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodDetailScreen from '@/app/food/detail';
import { useFoodStore } from '@/lib/data/foodStore';
import { openFoodDetail } from '@/lib/food/detailSubject';
import { act, findAll, renderScreen } from './helpers';

let mockCanGoBack = true;
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => mockCanGoBack },
  useLocalSearchParams: () => ({}),
  usePathname: () => '/food/detail',
}));
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  deleteFoodItem: jest.fn(),
  unsaveFood: jest.fn(),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const ITEM = { id: 'row-1', name: 'Rice', quantityG: 200, calories: 400, protein: 8, carbs: 88, fat: 2, version: 'v1' };

type Control = 'close' | 'remove';

function press(mode: 'logged' | 'saved', control: Control) {
  const s = useFoodStore.getState();
  s.reset();
  s.setDayMeals(s.selectedDate, [
    { id: 'm1', slot: 'Lunch', time: '12:30', method: 'manual', calories: 400, protein: 8, carbs: 88, fat: 2, items: [ITEM] },
  ]);
  openFoodDetail(mode === 'logged' ? { mode, item: ITEM, slot: 'Lunch' } : { mode, item: ITEM });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodDetailScreen />
    </SafeAreaProvider>,
  );
  jest.clearAllMocks();
  const [form] = findAll(tree, (p) => typeof p.onClose === 'function' && p.remove !== undefined);
  const run = control === 'close' ? (form.props.onClose as () => void) : (form.props.remove as { run: () => void }).run;
  act(() => run());
}

describe.each([
  ['the close on a logged food', 'logged', 'close'],
  ['Delete on a logged food', 'logged', 'remove'],
  ['Remove on a saved dish', 'saved', 'remove'],
] as const)('%s', (_name, mode, control) => {
  test('with nothing behind the sheet goes to the Food tab', () => {
    mockCanGoBack = false;
    press(mode, control);
    expect(router.back).not.toHaveBeenCalled();
    expect(router.replace).toHaveBeenCalledWith('/(tabs)/food');
  });

  test('with a screen behind the sheet goes back to it', () => {
    mockCanGoBack = true;
    press(mode, control);
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(router.replace).not.toHaveBeenCalled();
  });
});
