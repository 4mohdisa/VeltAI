// PHASE4_ROWS.md row 31, round 1631: New Recipe (src/app/food/new-recipe.tsx) sends every ingredient
// it lists, an edited one at its new grams. Two foods are added, the first is edited, and the one
// api.recipes.create call carries both (kcal whole, the macros unrounded), while the totals line rounds
// as the screen does. An edit rescales from the row's own whole kcal: 150 g chicken is 248 kcal, so
// 220 g is 248 × 220 / 150 = 363.7, sent as 364. Mocks as recipeCreate.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import NewRecipeScreen from '@/app/food/new-recipe';
import { useFoodSearch } from '@/lib/data';
import en from '@/lib/i18n/locales/en.json';
import type { FoodResult } from '@/lib/mock/data';
import { act, allText, buttonWithTitle, findAll, renderScreen } from './helpers';

const mockCreateRecipe = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ...jest.requireActual('@/lib/api').api,
    recipes: { list: () => Promise.resolve([]), create: (...args: unknown[]) => mockCreateRecipe(...args) },
  },
}));

const CHICKEN: FoodResult = { name: 'Chicken breast', kcalPer100: 165, protein: 31, carbs: 0, fat: 3.6, fibre: 0 };
const OATS: FoodResult = { name: 'Oats', kcalPer100: 389, protein: 16.9, carbs: 66.3, fat: 6.9, fibre: 10.6 };

jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useFoodSearch: jest.fn(),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
type Tree = ReturnType<typeof renderScreen>;

const press = (tree: Tree, accessibilityLabel: string) =>
  act(() => (findAll(tree, (p) => p.accessibilityLabel === accessibilityLabel)[0].props.onPress as () => void)());

/** Types `grams` into the open quantity step and adds it to the recipe. */
function commitGrams(tree: Tree, grams: string) {
  act(() => (findAll(tree, (p) => p.accessibilityLabel === 'Quantity in grams')[0].props.onChangeText as (v: string) => void)(grams));
  act(() => (buttonWithTitle(tree, 'Add to recipe')!.props.onPress as () => void)());
}

function addFood(tree: Tree, food: FoodResult, grams: string) {
  act(() => (buttonWithTitle(tree, 'Add ingredient')!.props.onPress as () => void)());
  press(tree, `Add ${food.name}`);
  commitGrams(tree, grams);
}

test('both ingredients are sent, the edited one at its new grams, and the totals round as shown', async () => {
  (useFoodSearch as jest.Mock).mockReturnValue({ results: [], recents: [CHICKEN, OATS], isLoading: false, error: null, refetch: jest.fn() });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NewRecipeScreen />
    </SafeAreaProvider>,
  );
  addFood(tree, CHICKEN, '150');
  addFood(tree, OATS, '40');
  press(tree, `Edit ${CHICKEN.name}`);
  commitGrams(tree, '220');
  act(() => (findAll(tree, (p) => p.label === 'Name')[0].props.onChangeText as (v: string) => void)('Chicken oats'));

  expect(allText(tree)).toContain(
    en.newRecipe.totalMacros
      .replace('{{kcal}}', '520')
      .replace('{{protein}}', '75')
      .replace('{{carbs}}', '27')
      .replace('{{fat}}', '11')
      .replace('{{fibre}}', '4'),
  );

  await act(async () => {
    (buttonWithTitle(tree, 'Save Recipe')!.props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });

  expect(mockCreateRecipe).toHaveBeenCalledTimes(1);
  expect(mockCreateRecipe).toHaveBeenCalledWith({
    name: 'Chicken oats',
    serving_count: 1,
    ingredients: [
      { food_name: 'Chicken breast', quantity_g: 220, calories: 364, protein: expect.closeTo(68.2), carbs: 0, fat: expect.closeTo(7.92), fibre: 0 },
      {
        food_name: 'Oats',
        quantity_g: 40,
        calories: 156,
        protein: expect.closeTo(6.76),
        carbs: expect.closeTo(26.52),
        fat: expect.closeTo(2.76),
        fibre: expect.closeTo(4.24),
      },
    ],
  });
});
