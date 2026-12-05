// PHASE4_ROWS.md row 31, round 1408: a new recipe (src/app/food/new-recipe.tsx) whose save
// times out after the server saved it is not saved again by Save Recipe. The server takes
// no Idempotency-Key for recipes, so the retry first looks for a recipe by this name that
// was not there before the first try (useCreateOnce). A rename between the tries is matched
// by any name the draft was sent with. api.recipes is a small in-memory server.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import NewRecipeScreen from '@/app/food/new-recipe';
import { useToastStore } from '@/components/display/toastStore';
import type { Recipe, RecipeInput } from '@/lib/api';
import en from '@/lib/i18n/locales/en.json';
import type { FoodResult } from '@/lib/mock/data';
import { __resetForTests, setQueueAccount } from '@/lib/offline/queue';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
}));

const mockServer = { recipes: [] as Recipe[], timeOutAfterSave: false };
const mockCreateRecipe = jest.fn(async (input: RecipeInput) => {
  const saved = { id: `rec_${mockServer.recipes.length + 1}`, name: input.name } as Recipe;
  mockServer.recipes.push(saved);
  if (mockServer.timeOutAfterSave) {
    mockServer.timeOutAfterSave = false;
    throw new Error('Request timed out');
  }
  return saved;
});
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ...jest.requireActual('@/lib/api').api,
    recipes: {
      list: async () => [...mockServer.recipes],
      create: (input: RecipeInput) => mockCreateRecipe(input),
    },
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

/** A new recipe named `name` with 80 g of oats; returns a tap on Save Recipe and a rename. */
function draft(name: string): { save: () => Promise<void>; rename: (to: string) => void } {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NewRecipeScreen />
    </SafeAreaProvider>,
  );
  const rename = (to: string) =>
    act(() => (findAll(tree, (p) => p.label === 'Name')[0].props.onChangeText as (v: string) => void)(to));
  rename(name);
  act(() => (buttonWithTitle(tree, 'Add ingredient')!.props.onPress as () => void)());
  act(() => (findAll(tree, (p) => p.accessibilityLabel === 'Add Oats')[0].props.onPress as () => void)());
  act(() => (findAll(tree, (p) => p.accessibilityLabel === 'Quantity in grams')[0].props.onChangeText as (v: string) => void)('80'));
  act(() => (buttonWithTitle(tree, 'Add to recipe')!.props.onPress as () => void)());
  const save = async () => {
    await act(async () => (buttonWithTitle(tree, 'Save Recipe')!.props.onPress as () => void)());
  };
  return { save, rename };
}

beforeEach(async () => {
  mockServer.recipes = [];
  mockServer.timeOutAfterSave = false;
  mockCreateRecipe.mockClear();
  jest.mocked(router.back).mockClear();
  useToastStore.getState().dismiss();
  await __resetForTests();
  await setQueueAccount('user-a');
});

test('Save Recipe again after a timeout the server had saved leaves one recipe and says it is saved', async () => {
  const { save } = draft('Overnight oats');
  mockServer.timeOutAfterSave = true;

  await save();
  expect(useToastStore.getState().current?.message).toBe(en.newRecipe.saveFailed);

  await save();
  expect(mockServer.recipes.map((r) => r.name)).toEqual(['Overnight oats']);
  expect(mockCreateRecipe).toHaveBeenCalledTimes(1);
  expect(useToastStore.getState().current?.message).toBe(en.newRecipe.saved);
});

test('a recipe of the same name saved before this draft does not stop the draft saving', async () => {
  mockServer.recipes = [{ id: 'old', name: 'Overnight oats' } as Recipe];
  const { save } = draft('Overnight oats');

  await save();
  expect(mockServer.recipes.map((r) => r.id)).toEqual(['old', 'rec_2']);
  expect(useToastStore.getState().current?.message).toBe(en.newRecipe.saved);
});

test('a rename between a timeout the server had saved and Save Recipe again does not save a second recipe', async () => {
  const { save, rename } = draft('Overnight oats');
  mockServer.timeOutAfterSave = true;

  await save();
  rename('Overnight oats, berries');
  await save();
  expect(mockServer.recipes).toHaveLength(1);
  expect(mockCreateRecipe).toHaveBeenCalledTimes(1);
  expect(router.back).toHaveBeenCalledTimes(1);
});
