// My dishes (src/app/food/saved.tsx): the one-tap + Add holds a saved dish to the
// server's per-entry bound, as every other log path does. The server keeps saved
// foods without that bound, so one over it is refused with a message, not shown
// as added and then dropped when the server refuses the log. Round 1403: one with a
// negative total is refused with its own message, not the "too large" one.
import SavedFoodsScreen from '@/app/food/saved';
import { logMeal, useSavedFoods } from '@/lib/data';
import en from '@/lib/i18n/locales/en.json';
import type { SavedFood } from '@/lib/mock/data';
import { act, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));

jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useSavedFoods: jest.fn(),
  logMeal: jest.fn(),
}));

const mockShowToast = jest.fn();
jest.mock('@/components/display/toastStore', () => ({
  showToast: (...args: unknown[]) => mockShowToast(...args),
}));

function pressAdd(food: SavedFood) {
  (useSavedFoods as jest.Mock).mockReturnValue({ data: [food], isLoading: false, error: null, refetch: jest.fn() });
  const tree = renderScreen(<SavedFoodsScreen />);
  const add = findAll(tree, (p) => p.accessibilityLabel === `Add ${food.name}` && typeof p.onPress === 'function')[0];
  act(() => (add.props.onPress as () => void)());
}

beforeEach(() => {
  (logMeal as jest.Mock).mockClear();
  mockShowToast.mockClear();
});

test('a saved dish over the bound logs nothing and says why', () => {
  pressAdd({ id: 's1', name: 'Party tray', servingG: 500, calories: 20001, protein: 10, carbs: 10, fat: 10 });
  expect(logMeal).not.toHaveBeenCalled();
  expect(mockShowToast).toHaveBeenCalledWith({ message: en.labelScan.amountTooLarge, tone: 'error' });
});

test('a saved dish with a negative total logs nothing and says it cannot be negative', () => {
  pressAdd({ id: 's3', name: 'Odd row', servingG: 100, calories: 120, protein: -1, carbs: 10, fat: 2 });
  expect(logMeal).not.toHaveBeenCalled();
  expect(mockShowToast).toHaveBeenCalledWith({ message: en.labelScan.amountNegative, tone: 'error' });
  expect(mockShowToast).not.toHaveBeenCalledWith(expect.objectContaining({ message: en.labelScan.amountTooLarge }));
});

test('a saved dish within the bound logs as before', () => {
  pressAdd({ id: 's2', name: 'Oats', servingG: 250, calories: 320, protein: 28, carbs: 40, fat: 8 });
  expect(logMeal).toHaveBeenCalledTimes(1);
  expect(mockShowToast).toHaveBeenCalledWith({ message: 'Added Oats.', tone: 'success' });
});
