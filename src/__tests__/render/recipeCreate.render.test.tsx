// New Recipe screen (PHASE2_ROWS.md row 8 "Saved foods / recipes / meals",
// create path) — no render test existed for this screen before. This
// EXECUTES the real screen; it is not a source-text grep. Copies the
// structure of customFoodSave.render.test.tsx: mock the data-module function
// the create call reaches (api.recipes.create), plus useFoodSearch (so the
// ingredient picker has a deterministic food to pick, instead of the real
// debounced search), fill the real fields through their onChangeText, and
// press the real save control.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import NewRecipeScreen from '@/app/food/new-recipe';
import { useToastStore } from '@/components/display/toastStore';
import { useFoodSearch } from '@/lib/data';
import type { FoodResult } from '@/lib/mock/data';
import { __resetForTests, setQueueAccount } from '@/lib/offline/queue';
import { act, allText, buttonWithTitle, findAll, renderScreen } from './helpers';

const mockCreateRecipe = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ...jest.requireActual('@/lib/api').api,
    recipes: { list: () => Promise.resolve([]), create: (...args: unknown[]) => mockCreateRecipe(...args) },
  },
}));

const FIXTURE_FOOD: FoodResult = { name: 'Chicken breast', kcalPer100: 165, protein: 31, carbs: 0, fat: 3.6, fibre: 0 };

jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useFoodSearch: jest.fn(() => ({ results: [], recents: [FIXTURE_FOOD], isLoading: false, error: null, refetch: jest.fn() })),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

beforeEach(() => {
  mockCreateRecipe.mockClear();
  (useFoodSearch as jest.Mock).mockReturnValue({ results: [], recents: [FIXTURE_FOOD], isLoading: false, error: null, refetch: jest.fn() });
});

/** Types `grams` into the open quantity step and adds it to the recipe. */
function commitGrams(tree: ReturnType<typeof renderScreen>, grams: string) {
  act(() => {
    const field = findAll(tree, (p) => p.accessibilityLabel === 'Quantity in grams')[0];
    (field.props.onChangeText as (v: string) => void)(grams);
  });
  act(() => {
    (buttonWithTitle(tree, 'Add to recipe')!.props.onPress as () => void)();
  });
}

/** Opens the screen, adds `grams` of the fixture food and names the recipe. */
function renderFilled(grams = '150') {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NewRecipeScreen />
    </SafeAreaProvider>,
  );
  act(() => {
    (buttonWithTitle(tree, 'Add ingredient')!.props.onPress as () => void)();
  });
  act(() => {
    const pick = findAll(tree, (p) => p.accessibilityLabel === `Add ${FIXTURE_FOOD.name}`)[0];
    (pick.props.onPress as () => void)();
  });
  commitGrams(tree, grams);
  act(() => {
    const name = findAll(tree, (p) => p.label === 'Name')[0];
    (name.props.onChangeText as (v: string) => void)('My Curry');
  });
  return tree;
}

const pressSave = (tree: ReturnType<typeof renderFilled>) =>
  (buttonWithTitle(tree, 'Save Recipe')!.props.onPress as () => void)();

test('adding an ingredient, naming the recipe and pressing Save Recipe calls api.recipes.create with the built payload', async () => {
  const tree = renderFilled();

  await act(async () => {
    pressSave(tree);
    await new Promise((r) => setImmediate(r));
  });

  expect(mockCreateRecipe).toHaveBeenCalledWith({
    name: 'My Curry',
    serving_count: 1,
    ingredients: [
      { food_name: 'Chicken breast', quantity_g: 150, calories: 248, protein: 46.5, carbs: 0, fat: 5.4, fibre: 0 },
    ],
  });
});

// 6 g at 10 kcal per 100 g logs 1 kcal; edited to 3 g it is exactly half of that, 0.5 kcal, which
// rounds half up to 1. The old inline sum, (1 / 6) * 100, gave 0.4999... here and logged 0.
test('editing an ingredient to a new weight rescales its kcal from the per 100 g basis, rounding half up', async () => {
  (useFoodSearch as jest.Mock).mockReturnValue({
    results: [],
    recents: [{ ...FIXTURE_FOOD, kcalPer100: 10 }],
    isLoading: false,
    error: null,
    refetch: jest.fn(),
  });
  const tree = renderFilled('6');
  act(() => {
    const row = findAll(tree, (p) => p.accessibilityLabel === `Edit ${FIXTURE_FOOD.name}`)[0];
    (row.props.onPress as () => void)();
  });
  commitGrams(tree, '3');

  await act(async () => {
    pressSave(tree);
    await new Promise((r) => setImmediate(r));
  });

  expect(mockCreateRecipe.mock.calls[0][0].ingredients).toEqual([
    expect.objectContaining({ food_name: FIXTURE_FOOD.name, quantity_g: 3, calories: 1 }),
  ]);
});

test('two quick presses of Save Recipe create one recipe, and after a failed save the next press saves again', async () => {
  let refuse: (e: Error) => void = () => undefined;
  mockCreateRecipe.mockReturnValueOnce(new Promise((_, reject) => (refuse = reject))).mockResolvedValue({ id: 'recipe-1' });
  const tree = renderFilled();

  await act(async () => {
    pressSave(tree);
    pressSave(tree);
  });
  expect(mockCreateRecipe).toHaveBeenCalledTimes(1);

  await act(async () => refuse(new Error('503')));
  await act(async () => {
    pressSave(tree);
    await new Promise((r) => setImmediate(r));
  });
  expect(mockCreateRecipe).toHaveBeenCalledTimes(2);
});

describe.each([
  ['a sign out', () => setQueueAccount(null)],
  ['a switch of account', () => setQueueAccount('user-b')],
])("A's recipe answered after %s", (_label, leave) => {
  afterEach(() => act(() => setQueueAccount(null)));

  test.each(['saved', 'failed'] as const)('when %s shows no toast, does not go back, and the form starts afresh with nothing to save', async (outcome) => {
    await __resetForTests();
    await setQueueAccount('user-a');
    let end = { saved: () => undefined as void, failed: () => undefined as void };
    mockCreateRecipe.mockReturnValueOnce(
      new Promise((resolve, reject) => {
        end = { saved: () => resolve({ id: 'recipe-1' }), failed: () => reject(new Error('503')) };
      }),
    );
    const tree = renderFilled();
    await act(async () => pressSave(tree));
    expect(mockCreateRecipe).toHaveBeenCalledTimes(1);
    useToastStore.setState({ current: null });
    jest.mocked(router.back).mockClear();

    await act(leave);
    await act(async () => {
      end[outcome]();
      await new Promise((r) => setImmediate(r));
    });
    expect(useToastStore.getState().current).toBeNull();
    expect(router.back).not.toHaveBeenCalled();
    expect(buttonWithTitle(tree, 'Save Recipe')!.props.loading).toBe(false);
    expect(buttonWithTitle(tree, 'Save Recipe')!.props.disabled).toBe(true);
    expect(findAll(tree, (p) => p.label === 'Name' && typeof p.onChangeText === 'function')[0].props.value).toBe('');
    expect(allText(tree)).not.toContain(FIXTURE_FOOD.name);

    await act(async () => {
      pressSave(tree);
      await new Promise((r) => setImmediate(r));
    });
    expect(mockCreateRecipe).toHaveBeenCalledTimes(1);
  });
});
