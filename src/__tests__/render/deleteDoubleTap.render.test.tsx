// PHASE4_ROWS.md row 31, round 1579: Delete asks to confirm, and the screen stays up until the
// delete's navigation or swipe close finishes, so a second tap before then could raise a second
// confirm. Confirming both must delete or un-save once and show one toast: the food detail
// sheet (src/app/food/detail.tsx) for a logged row and a saved dish, and the swipe Delete on
// My dishes (src/app/food/saved.tsx, through SwipeableRow). Mocks as in foodSaved.render.test.tsx.
import type { ReactNode, Ref } from 'react';
import { Alert } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodDetailScreen from '@/app/food/detail';
import SavedFoodsScreen from '@/app/food/saved';
import { useSavedFoods } from '@/lib/data';
import { useFoodStore } from '@/lib/data/foodStore';
import { openFoodDetail } from '@/lib/food/detailSubject';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(cb, [cb]),
  usePathname: () => '/food/detail',
}));

const mockDeleteFoodItem = jest.fn();
const mockUnsaveFood = jest.fn();
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useSavedFoods: jest.fn(() => ({ data: [], isLoading: false, error: null, refetch: jest.fn() })),
  deleteFoodItem: (...args: unknown[]) => mockDeleteFoodItem(...args),
  unsaveFood: (...args: unknown[]) => mockUnsaveFood(...args),
}));

const mockShowToast = jest.fn();
jest.mock('@/components/display/toastStore', () => ({
  ...jest.requireActual('@/components/display/toastStore'),
  showToast: (...args: unknown[]) => mockShowToast(...args),
}));

// The real ReanimatedSwipeable's ref.close() runs a worklet this environment lacks; this
// stand-in renders the Delete action and a close() that does nothing.
jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => {
  const { forwardRef, useImperativeHandle } = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const MockSwipeable = forwardRef(
    ({ children, renderRightActions }: { children?: ReactNode; renderRightActions?: () => ReactNode }, ref: Ref<{ close: () => void }>) => {
      useImperativeHandle(ref, () => ({ close: () => {} }));
      return (
        <View>
          {children}
          {renderRightActions?.()}
        </View>
      );
    },
  );
  return { __esModule: true, default: MockSwipeable };
});

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const ITEM = { id: 'it_rice', name: 'Rice', quantityG: 200, calories: 400, protein: 8, carbs: 88, fat: 2 };
const DISH = { id: 's1', name: 'Oats', servingG: 250, calories: 320, protein: 28, carbs: 40, fat: 8 };

type AlertButton = { style?: string; onPress?: () => void };
let alertSpy: jest.SpyInstance;
let openConfirms: AlertButton[][];
beforeEach(() => {
  mockDeleteFoodItem.mockClear();
  mockUnsaveFood.mockClear();
  mockShowToast.mockClear();
  const s = useFoodStore.getState();
  s.setDayMeals(s.selectedDate, [
    { id: 'm1', slot: 'Lunch', time: '12:30', method: 'manual', calories: 400, protein: 8, carbs: 88, fat: 2, items: [ITEM] },
  ]);
  // Confirms stay open until the test answers them, as on a device after two quick taps.
  openConfirms = [];
  alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
    openConfirms.push((buttons ?? []) as AlertButton[]);
  });
});
afterEach(() => {
  alertSpy.mockRestore();
  unmountAll();
});

const renderSheet = () =>
  renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodDetailScreen />
    </SafeAreaProvider>,
  );

/** Two taps before any confirm is answered, then Delete on every confirm that opened. */
const pressTwiceAndConfirm = (onPress: () => void) =>
  act(() => {
    onPress();
    onPress();
    openConfirms.forEach((buttons) => buttons.find((b) => b.style === 'destructive')?.onPress?.());
  });

test("a logged row's Delete pressed twice deletes it once with one toast", () => {
  openFoodDetail({ mode: 'logged', item: ITEM, slot: 'Lunch' });
  const tree = renderSheet();
  pressTwiceAndConfirm(buttonWithTitle(tree, en.food.deleteItem)!.props.onPress as () => void);
  expect([mockDeleteFoodItem.mock.calls.length, mockShowToast.mock.calls.length]).toEqual([1, 1]);
});

test("a saved dish's Remove pressed twice un-saves it once with one toast", () => {
  const { servingG, ...values } = DISH;
  openFoodDetail({ mode: 'saved', item: { ...values, quantityG: servingG } });
  const tree = renderSheet();
  pressTwiceAndConfirm(buttonWithTitle(tree, en.food.savedRemoveAction)!.props.onPress as () => void);
  expect([mockUnsaveFood.mock.calls.length, mockShowToast.mock.calls.length]).toEqual([1, 1]);
});

test("My dishes' swipe Delete pressed twice un-saves once with one toast", () => {
  jest.mocked(useSavedFoods).mockReturnValue({ data: [DISH], isLoading: false, error: null, refetch: jest.fn() } as never);
  const tree = renderScreen(<SavedFoodsScreen />);
  pressTwiceAndConfirm(findAll(tree, (p) => p.accessibilityLabel === en.food.unsave && typeof p.onPress === 'function')[0].props.onPress as () => void);
  expect([mockUnsaveFood.mock.calls.length, mockShowToast.mock.calls.length]).toEqual([1, 1]);
});

test("My dishes' swipe Delete opens its confirm again after Cancel", () => {
  jest.mocked(useSavedFoods).mockReturnValue({ data: [DISH], isLoading: false, error: null, refetch: jest.fn() } as never);
  const tree = renderScreen(<SavedFoodsScreen />);
  const press = findAll(tree, (p) => p.accessibilityLabel === en.food.unsave && typeof p.onPress === 'function')[0].props.onPress as () => void;
  act(() => {
    press();
    openConfirms[0].find((b) => b.style === 'cancel')?.onPress?.();
    press();
  });
  expect(openConfirms).toHaveLength(2);
});
