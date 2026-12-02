// Custom food (src/app/food/custom-food.tsx), calories with a decimal comma: the
// check reads "250,5" the way the save does, as 250.5, so Save is enabled; text
// that is no number still shows the error, and the per-entry bound still holds.
// Same mocks as customFood.limits.render.test.tsx.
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

function typeCalories(calories: string) {
  const tree = renderScreen(<CustomFoodScreen />);
  const field = (label: string) => findAll(tree, (p) => p.label === label && typeof p.onChangeText === 'function')[0];
  act(() => {
    (field(en.food.nameField).props.onChangeText as (v: string) => void)('Feast');
    (field(en.customFood.caloriesLabel).props.onChangeText as (v: string) => void)(calories);
  });
  const save = () => buttonWithTitle(tree, en.customFood.saveButton)!;
  return {
    error: () => field(en.customFood.caloriesLabel).props.error,
    disabled: () => save().props.disabled,
    press: () => act(() => (save().props.onPress as () => void)()),
  };
}

beforeEach(() => {
  useFoodStore.getState().reset();
  mockCreateSaved.mockReset().mockReturnValue(new Promise(() => {}));
  mockRunOrQueue.mockReset().mockReturnValue(new Promise(() => {}));
  mockShowToast.mockClear();
});

test('"250,5" enables Save, and the saved food and its log carry 250.5', () => {
  const form = typeCalories('250,5');
  expect([form.error(), form.disabled()]).toEqual([undefined, false]);
  form.press();
  expect(mockCreateSaved).toHaveBeenCalledWith(expect.objectContaining({ food_name: 'Feast', calories: 250.5 }));
  expect(mockRunOrQueue.mock.calls[0][1]).toEqual(expect.objectContaining({ calories: 250.5 }));
});

test('"abc" still shows the calorie error and keeps Save disabled', () => {
  const form = typeCalories('abc');
  expect([form.error(), form.disabled()]).toEqual([en.customFood.calorieError, true]);
});

test('a comma value over the bound is still refused as too large', () => {
  const form = typeCalories('20001,5');
  form.press();
  expect([mockCreateSaved.mock.calls, mockRunOrQueue.mock.calls]).toEqual([[], []]);
  expect(mockShowToast).toHaveBeenCalledWith({ message: en.labelScan.amountTooLarge, tone: 'error' });
});
