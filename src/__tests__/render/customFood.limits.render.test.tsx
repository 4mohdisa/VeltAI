// Custom food (src/app/food/custom-food.tsx), opened from a meal so Save also logs
// 100 g: values over the server's per-entry bound send no request, write nothing to
// the queue and say why; values exactly at the bound save and log as before. The
// real saveFood and logMeal run; only the saved-food POST and the queue are mocked.
import CustomFoodScreen from '@/app/food/custom-food';
import { useFoodStore } from '@/lib/data/foodStore';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

const mockCreateSaved = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ...jest.requireActual('@/lib/api').api,
    savedFoods: { create: (...args: unknown[]) => mockCreateSaved(...args) },
  },
}));

const mockRunOrQueue = jest.fn();
jest.mock('@/lib/offline/queue', () => ({
  ...jest.requireActual('@/lib/offline/queue'),
  runOrQueue: (...args: unknown[]) => mockRunOrQueue(...args),
}));

const mockShowToast = jest.fn();
jest.mock('@/components/display/toastStore', () => ({
  ...jest.requireActual('@/components/display/toastStore'),
  showToast: (...args: unknown[]) => mockShowToast(...args),
}));

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({ slot: 'Lunch' }),
  usePathname: () => '/food/custom-food',
  Href: {},
}));

function saveWithCalories(calories: string) {
  const tree = renderScreen(<CustomFoodScreen />);
  const field = (label: string) => findAll(tree, (p) => p.label === label && typeof p.onChangeText === 'function')[0];
  act(() => {
    (field(en.food.nameField).props.onChangeText as (v: string) => void)('Feast');
    (field(en.customFood.caloriesLabel).props.onChangeText as (v: string) => void)(calories);
  });
  act(() => (buttonWithTitle(tree, en.customFood.saveButton)!.props.onPress as () => void)());
}

beforeEach(() => {
  useFoodStore.getState().reset();
  mockCreateSaved.mockReset().mockReturnValue(new Promise(() => {}));
  mockRunOrQueue.mockReset().mockReturnValue(new Promise(() => {}));
  mockShowToast.mockClear();
});

test('over the bound: no request, nothing queued, and the reason is shown', () => {
  const saved = useFoodStore.getState().savedFoods;
  saveWithCalories('20001');
  expect([mockCreateSaved.mock.calls, mockRunOrQueue.mock.calls]).toEqual([[], []]);
  expect(useFoodStore.getState().savedFoods).toBe(saved);
  expect(mockShowToast).toHaveBeenCalledWith({ message: en.labelScan.amountTooLarge, tone: 'error' });
});

test('exactly at the bound: the food is saved and 100 g of it is logged as before', () => {
  saveWithCalories('20000');
  expect(mockCreateSaved).toHaveBeenCalledWith(expect.objectContaining({ food_name: 'Feast', calories: 20000 }));
  expect(mockRunOrQueue.mock.calls[0].slice(0, 2)).toEqual([
    '/api/food/logs',
    expect.objectContaining({ food_name: 'Feast', calories: 20000, quantity: 100 }),
  ]);
});
