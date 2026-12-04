// PHASE4_ROWS.md row 31, round 1404: New Recipe (src/app/food/new-recipe.tsx) holds an
// ingredient's grams to the per-entry bound a log is (ENTRY_LIMITS.quantity, through
// entryLimitMessage). One over it is refused with the "too large" message and the recipe
// cannot be saved with it; one at the bound is added and saves. The food is light, so
// only the grams can reach the bound.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import NewRecipeScreen from '@/app/food/new-recipe';
import { useToastStore } from '@/components/display/toastStore';
import { ENTRY_LIMITS } from '@/lib/food/entryLimits';
import en from '@/lib/i18n/locales/en.json';
import type { FoodResult } from '@/lib/mock/data';
import { __resetForTests, setQueueAccount } from '@/lib/offline/queue';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
}));

const mockCreateRecipe = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ...jest.requireActual('@/lib/api').api,
    recipes: { list: () => Promise.resolve([]), create: (...args: unknown[]) => mockCreateRecipe(...args) },
  },
}));

const BROTH: FoodResult = { name: 'Broth', kcalPer100: 5, protein: 0, carbs: 0, fat: 0, fibre: 0 };

jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useFoodSearch: jest.fn(() => ({ results: [], recents: [BROTH], isLoading: false, error: null, refetch: jest.fn() })),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

beforeEach(async () => {
  mockCreateRecipe.mockReset();
  mockCreateRecipe.mockResolvedValue({ id: 'r1' });
  useToastStore.getState().dismiss();
  await __resetForTests();
  await setQueueAccount('user-a');
});

/** Names the recipe, adds `grams` of broth, then presses Save Recipe. */
async function addBrothAndSave(grams: number) {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NewRecipeScreen />
    </SafeAreaProvider>,
  );
  act(() => (findAll(tree, (p) => p.label === 'Name')[0].props.onChangeText as (v: string) => void)('Stock'));
  act(() => (buttonWithTitle(tree, 'Add ingredient')!.props.onPress as () => void)());
  act(() => (findAll(tree, (p) => p.accessibilityLabel === 'Add Broth')[0].props.onPress as () => void)());
  act(() =>
    (findAll(tree, (p) => p.accessibilityLabel === 'Quantity in grams')[0].props.onChangeText as (v: string) => void)(
      String(grams),
    ),
  );
  act(() => (buttonWithTitle(tree, 'Add to recipe')!.props.onPress as () => void)());
  await act(async () => (buttonWithTitle(tree, 'Save Recipe')!.props.onPress as () => void)());
}

test('an ingredient over the grams bound is refused with the too large message and nothing saves', async () => {
  await addBrothAndSave(ENTRY_LIMITS.quantity + 1);

  expect(useToastStore.getState().current).toMatchObject({ message: en.labelScan.amountTooLarge, tone: 'error' });
  expect(mockCreateRecipe).not.toHaveBeenCalled();
});

test('an ingredient at the grams bound is added and the recipe saves', async () => {
  await addBrothAndSave(ENTRY_LIMITS.quantity);

  expect(mockCreateRecipe).toHaveBeenCalledTimes(1);
  expect(mockCreateRecipe.mock.calls[0][0].ingredients).toEqual([
    expect.objectContaining({ food_name: 'Broth', quantity_g: ENTRY_LIMITS.quantity }),
  ]);
  expect(useToastStore.getState().current?.message).toBe(en.newRecipe.saved);
});
