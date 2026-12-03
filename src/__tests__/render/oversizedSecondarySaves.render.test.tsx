// PHASE4_ROWS.md row 31: the Food detail sheet's secondary saves (src/app/food/detail.tsx),
// "Save changes" on a saved dish and "Save to my dishes" on a logged item, hold values
// over the server's per-entry bound to the same check as the main button: they say why
// and write nothing. Values within it save once, even for two taps in the same frame.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodDetailScreen from '@/app/food/detail';
import { editSavedFood, saveFood } from '@/lib/data';
import { useFoodStore } from '@/lib/data/foodStore';
import { openFoodDetail, type DetailItem } from '@/lib/food/detailSubject';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, renderScreen, unmountAll } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  usePathname: () => '/food/detail',
}));
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  editSavedFood: jest.fn(),
  saveFood: jest.fn(),
}));

const mockShowToast = jest.fn();
jest.mock('@/components/display/toastStore', () => ({
  ...jest.requireActual('@/components/display/toastStore'),
  showToast: (...args: unknown[]) => mockShowToast(...args),
}));

// The pad reads the home-indicator inset, so the sheet needs the root SafeAreaProvider.
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const NORMAL: DetailItem = { id: 'f1', name: 'Rice', quantityG: 200, calories: 400, protein: 8, carbs: 88, fat: 2 };
const OVERSIZED: DetailItem = { ...NORMAL, calories: 20001 };

const BUTTONS = [
  {
    name: 'Save changes on a saved dish',
    title: en.food.saveChanges,
    write: editSavedFood,
    open: (item: DetailItem) => openFoodDetail({ mode: 'saved', item }),
  },
  {
    name: 'Save to my dishes on a logged item',
    title: en.food.saveToDishes,
    write: saveFood,
    open: (item: DetailItem) => {
      const s = useFoodStore.getState();
      s.setDayMeals(s.selectedDate, [
        { id: 'm1', slot: 'Lunch', time: '12:30', method: 'manual', calories: item.calories, protein: 8, carbs: 88, fat: 2, items: [item] },
      ]);
      openFoodDetail({ mode: 'logged', item, slot: 'Lunch' });
    },
  },
];

beforeEach(() => {
  useFoodStore.getState().reset();
  jest.mocked(editSavedFood).mockClear();
  jest.mocked(saveFood).mockClear();
  mockShowToast.mockClear();
});

afterEach(unmountAll);

function pressTwice(title: string) {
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

describe.each(BUTTONS)('$name', ({ title, write, open }) => {
  test('over the bound: says why and writes nothing', () => {
    open(OVERSIZED);
    pressTwice(title);
    expect(write).not.toHaveBeenCalled();
    expect(mockShowToast).toHaveBeenCalledWith({ message: en.labelScan.amountTooLarge, tone: 'error' });
  });

  test('within the bound: saves once for two taps', () => {
    open(NORMAL);
    pressTwice(title);
    expect(write).toHaveBeenCalledTimes(1);
    expect(mockShowToast).not.toHaveBeenCalledWith(expect.objectContaining({ message: en.labelScan.amountTooLarge }));
  });
});
