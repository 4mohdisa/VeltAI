// Round 1415 refactor: the go-back-or-fallback copies now call closeOrFallback
// (src/lib/nav.ts). The glass back and close buttons fall back to the home tab, and a
// saved new recipe to Meals, when nothing is behind them. Callers whose fallback is
// pinned elsewhere: ai-consent (aiConsentScreen), ai-query (aiQuery), gym muscles
// (gymMuscles), gym log (gymLogNiceClose) and onboarding (onboardingScaffold).
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import NewRecipeScreen from '@/app/food/new-recipe';
import { GlassBackButton, GlassCloseButton } from '@/components/navigation/GlassButtons';
import en from '@/lib/i18n/locales/en.json';
import type { FoodResult } from '@/lib/mock/data';
import { __resetForTests, setQueueAccount } from '@/lib/offline/queue';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

const mockCanGoBack = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => mockCanGoBack() },
  useLocalSearchParams: () => ({}),
}));

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ...jest.requireActual('@/lib/api').api,
    recipes: { list: () => Promise.resolve([]), create: () => Promise.resolve({ id: 'r1' }) },
  },
}));

const OATS: FoodResult = { name: 'Oats', kcalPer100: 380, protein: 13, carbs: 60, fat: 7, fibre: 10 };
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useFoodSearch: () => ({ results: [], recents: [OATS], isLoading: false, error: null, refetch: jest.fn() }),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

beforeEach(() => {
  jest.mocked(router.back).mockClear();
  jest.mocked(router.replace).mockClear();
});

const press = (tree: ReturnType<typeof renderScreen>, label: string) =>
  act(() => (findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onPress === 'function')[0].props.onPress as () => void)());

describe.each([
  ['back', <GlassBackButton key="back" />, en.common.goBack],
  ['close', <GlassCloseButton key="close" />, en.common.close],
])('the glass %s button with no onPress', (_name, button, label) => {
  test('goes back when a screen is behind it', () => {
    mockCanGoBack.mockReturnValue(true);
    press(renderScreen(button), label);
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(router.replace).not.toHaveBeenCalled();
  });

  test('falls back to the home tab when nothing is behind it', () => {
    mockCanGoBack.mockReturnValue(false);
    press(renderScreen(button), label);
    expect(router.back).not.toHaveBeenCalled();
    expect(router.replace).toHaveBeenCalledWith('/(tabs)');
  });
});

/** Names a recipe, adds 80 g of oats and saves it. */
async function saveRecipe() {
  await __resetForTests();
  await setQueueAccount('user-a');
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NewRecipeScreen />
    </SafeAreaProvider>,
  );
  act(() => (findAll(tree, (p) => p.label === 'Name')[0].props.onChangeText as (v: string) => void)('Porridge'));
  act(() => (buttonWithTitle(tree, 'Add ingredient')!.props.onPress as () => void)());
  press(tree, 'Add Oats');
  act(() => (findAll(tree, (p) => p.accessibilityLabel === 'Quantity in grams')[0].props.onChangeText as (v: string) => void)('80'));
  act(() => (buttonWithTitle(tree, 'Add to recipe')!.props.onPress as () => void)());
  await act(async () => (buttonWithTitle(tree, 'Save Recipe')!.props.onPress as () => void)());
}

test('a saved new recipe goes back when a screen is behind it', async () => {
  mockCanGoBack.mockReturnValue(true);
  await saveRecipe();
  expect(router.back).toHaveBeenCalledTimes(1);
  expect(router.replace).not.toHaveBeenCalled();
});

test('a saved new recipe falls back to Meals when nothing is behind it', async () => {
  mockCanGoBack.mockReturnValue(false);
  await saveRecipe();
  expect(router.back).not.toHaveBeenCalled();
  expect(router.replace).toHaveBeenCalledWith('/food/meals');
});
