// Row 31, round 1377: both ways out of the custom food sheet (src/app/food/custom-food.tsx),
// its close and Save, go back to the screen behind it, or to the Food tab when it was
// opened with nothing behind it, where it used to stay put. Mounts the real screen;
// the two writes are mocked.
import { router } from 'expo-router';

import CustomFoodScreen from '@/app/food/custom-food';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

let mockCanGoBack = true;
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => mockCanGoBack },
  useLocalSearchParams: () => ({}),
  usePathname: () => '/food/custom-food',
}));
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  logMeal: jest.fn(),
  saveFood: jest.fn(),
}));

function press(control: 'close' | 'save') {
  const tree = renderScreen(<CustomFoodScreen />);
  const field = (label: string) => findAll(tree, (p) => p.label === label && typeof p.onChangeText === 'function')[0];
  act(() => {
    (field(en.food.nameField).props.onChangeText as (v: string) => void)('Feast');
    (field(en.customFood.caloriesLabel).props.onChangeText as (v: string) => void)('250');
    (field(en.labelScan.protein).props.onChangeText as (v: string) => void)('0');
    (field(en.labelScan.carbs).props.onChangeText as (v: string) => void)('0');
    (field(en.labelScan.fat).props.onChangeText as (v: string) => void)('0');
  });
  jest.clearAllMocks();
  const run =
    control === 'close'
      ? (findAll(tree, (p) => typeof p.onClose === 'function')[0].props.onClose as () => void)
      : (buttonWithTitle(tree, en.customFood.saveButton)!.props.onPress as () => void);
  act(() => run());
}

describe.each([
  ['the close', 'close'],
  ['Save', 'save'],
] as const)('%s', (_name, control) => {
  test('with nothing behind the sheet goes to the Food tab', () => {
    mockCanGoBack = false;
    press(control);
    expect(router.back).not.toHaveBeenCalled();
    expect(router.replace).toHaveBeenCalledWith('/(tabs)/food');
  });

  test('with a screen behind the sheet goes back to it', () => {
    mockCanGoBack = true;
    press(control);
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(router.replace).not.toHaveBeenCalled();
  });
});
