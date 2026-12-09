// Custom food (src/app/food/custom-food.tsx), calories with a decimal comma: the
// check reads "250,5" the way the save does, as 250.5, so Save is enabled; text
// that is no number still shows the error, and the per-entry bound still holds.
// Round 473: 0 kcal is a real value (water, diet drinks) and saves as 0, as label
// scan takes it; a negative shows the error; a blank is never saved as 0.
// Same mocks as customFood.limits.render.test.tsx.
import CustomFoodScreen from '@/app/food/custom-food';
import { useFoodStore } from '@/lib/data/foodStore';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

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
    (field(en.labelScan.protein).props.onChangeText as (v: string) => void)('0');
    (field(en.labelScan.carbs).props.onChangeText as (v: string) => void)('0');
    (field(en.labelScan.fat).props.onChangeText as (v: string) => void)('0');
  });
  const save = () => buttonWithTitle(tree, en.customFood.saveButton)!;
  return {
    error: () => field(en.customFood.caloriesLabel).props.error,
    disabled: () => save().props.disabled,
    shows: (text: string) => findAll(tree, (p) => p.children === text).length > 0,
    press: () => act(() => (save().props.onPress as () => void)()),
  };
}

beforeEach(() => {
  useFoodStore.getState().reset();
  mockRunOrQueue.mockReset().mockReturnValue(new Promise(() => {}));
  mockShowToast.mockClear();
});

test('"250,5" enables Save, and the saved food and its log carry 250.5', () => {
  const form = typeCalories('250,5');
  expect([form.error(), form.disabled()]).toEqual([undefined, false]);
  form.press();
  expect(mockRunOrQueue.mock.calls.map((c) => c.slice(0, 2))).toEqual([
    ['/api/food/saved', expect.objectContaining({ food_name: 'Feast', calories: 250.5 })],
    ['/api/food/logs', expect.objectContaining({ calories: 250.5 })],
  ]);
});

test('"abc" still shows the calorie error and keeps Save disabled', () => {
  const form = typeCalories('abc');
  expect([form.error(), form.disabled()]).toEqual([en.customFood.calorieError, true]);
});

test.each(['0', '0,0', ' 0 '])('%j kcal enables Save, and the saved food and its log carry calories 0, not null', (typed) => {
  const form = typeCalories(typed);
  expect([form.error(), form.disabled()]).toEqual([undefined, false]);
  form.press();
  const bodies = mockRunOrQueue.mock.calls.map((c) => c[1] as { calories: unknown });
  expect(bodies).toHaveLength(2);
  for (const body of bodies) expect(body.calories).toBe(0);
});

test('a negative shows the calorie error and keeps Save disabled', () => {
  const form = typeCalories('-5');
  expect([form.error(), form.disabled()]).toEqual([en.customFood.calorieError, true]);
  form.press();
  expect(mockRunOrQueue).not.toHaveBeenCalled();
});

test.each(['', '  '])('blank calories %j: the hint, no error, Save off, and nothing is saved as 0', (typed) => {
  const form = typeCalories(typed);
  expect([form.error(), form.disabled(), form.shows(en.customFood.caloriesNeeded)]).toEqual([undefined, true, true]);
  form.press();
  expect(mockRunOrQueue).not.toHaveBeenCalled();
});

test('a comma value over the bound is still refused as too large', () => {
  const form = typeCalories('20001,5');
  form.press();
  expect(mockRunOrQueue).not.toHaveBeenCalled();
  expect(mockShowToast).toHaveBeenCalledWith({ message: en.labelScan.amountTooLarge, tone: 'error' });
});
