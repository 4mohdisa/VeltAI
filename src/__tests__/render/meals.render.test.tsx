// Row 31 soak round 11: My Meals (src/app/food/meals.tsx) as a whole screen. The two
// lists have their own tests (savedMealsList, recipesList); these cover what those
// leave out: the loading state, Retry from a first read that failed, the touch
// targets, and the Recipes segment with its new recipe action.
import type { ReactElement } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import MealsScreen from '@/app/food/meals';
import type { Recipe, SavedMeal } from '@/lib/api';
import { layout } from '@/lib/design/tokens';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

const mockMeals = jest.fn();
const mockRecipes = jest.fn();
jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return {
    ...actual,
    api: {
      ...actual.api,
      savedMeals: { list: (...args: unknown[]) => mockMeals(...args), log: jest.fn() },
      recipes: { list: (...args: unknown[]) => mockRecipes(...args), log: jest.fn() },
    },
  };
});

// A marker in place of the animated skeleton, so the loading state can be counted.
jest.mock('@/components/display', () => {
  const { View } = jest.requireActual('react-native');
  const mockReact = jest.requireActual('react');
  return {
    ...jest.requireActual('@/components/display'),
    SkeletonCard: (): ReactElement => mockReact.createElement(View, { testID: 'skeleton-card' }),
  };
});

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
  usePathname: () => '/food/meals',
  Href: {},
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const BOWL: SavedMeal = {
  id: 'meal-1',
  user_id: 'u1',
  name: 'Chicken bowl',
  total_calories: 640,
  last_logged: null,
  created_at: '2026-12-01T00:00:00Z',
  items: [],
} as unknown as SavedMeal;
const CHILI = { id: 'recipe-1', name: 'Chili', total_calories: 1800, serving_count: 4 } as unknown as Recipe;

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

async function renderMeals() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <MealsScreen />
    </SafeAreaProvider>,
  );
  await settle();
  return tree;
}
type Tree = Awaited<ReturnType<typeof renderMeals>>;

const says = (tree: Tree, text: string) => findAll(tree, (p) => p.children === text).length > 0;
const skeletons = (tree: Tree) => findAll(tree, (p) => p.testID === 'skeleton-card' && p.children === undefined).length;
const pressable = (tree: Tree, label: string) => findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onPress === 'function')[0];
const press = async (node: { props: Record<string, unknown> }) => {
  await act(async () => {
    (node.props.onPress as () => void)();
  });
  await settle();
};
const flat = (style: unknown) => StyleSheet.flatten(style as StyleProp<ViewStyle>) ?? {};

describe('Soak round 11: My Meals', () => {
  beforeEach(() => {
    mockMeals.mockReset().mockResolvedValue([]);
    mockRecipes.mockReset().mockResolvedValue([]);
    (router.push as jest.Mock).mockClear();
  });

  test('loading: while the read is open the list shows skeletons, not the empty or the error copy', async () => {
    let answer: (meals: SavedMeal[]) => void = () => {};
    mockMeals.mockReturnValue(new Promise<SavedMeal[]>((resolve) => (answer = resolve)));
    const tree = await renderMeals();

    expect(skeletons(tree)).toBeGreaterThan(0);
    expect(says(tree, en.savedMeals.emptyTitle)).toBe(false);
    expect(says(tree, en.errorState.message)).toBe(false);

    await act(async () => answer([BOWL]));
    await settle();
    expect(skeletons(tree)).toBe(0);
    expect(says(tree, BOWL.name)).toBe(true);
  });

  test('error: a first read that fails offers Retry at button height, and Retry reads again and shows the meals', async () => {
    mockMeals.mockRejectedValueOnce(new Error('Network request failed')).mockResolvedValueOnce([BOWL]);
    const tree = await renderMeals();

    expect(says(tree, en.errorState.message)).toBe(true);
    expect(says(tree, en.savedMeals.emptyTitle)).toBe(false);
    const retry = buttonWithTitle(tree, en.errorState.retry)!;
    const tall = retry.findAll((n) => typeof n.type === 'string' && Number(flat(n.props.style).minHeight) >= layout.tapTarget);
    expect(tall.length).toBeGreaterThan(0);

    await press(retry);

    expect(mockMeals).toHaveBeenCalledTimes(2);
    expect(says(tree, en.errorState.message)).toBe(false);
    expect(says(tree, BOWL.name)).toBe(true);
  });

  test('empty: no saved meals shows the empty copy with no action of its own', async () => {
    const tree = await renderMeals();

    expect(says(tree, en.savedMeals.emptyTitle)).toBe(true);
    expect(buttonWithTitle(tree, en.savedMeals.logNow)).toBeUndefined();
    expect(buttonWithTitle(tree, en.recipesList.newRecipe)).toBeUndefined();
  });

  test('data: a saved meal shows with its Log now button, and the header + is a 44 pt target that opens a new recipe', async () => {
    mockMeals.mockResolvedValue([BOWL]);
    const tree = await renderMeals();

    expect(says(tree, BOWL.name)).toBe(true);
    expect(buttonWithTitle(tree, en.savedMeals.logNow)!.props.accessibilityLabel).toBe(`Log ${BOWL.name}`);

    const add = pressable(tree, en.meals.newRecipeLabel);
    const circle = add.findAll((n) => flat(n.props.style).width === layout.tapTarget && flat(n.props.style).height === layout.tapTarget);
    expect(circle.length).toBeGreaterThan(0);
    await press(add);
    expect(router.push).toHaveBeenCalledWith('/food/new-recipe');
  });

  test('Recipes: the segment swaps the list, and its empty state opens a new recipe', async () => {
    const tree = await renderMeals();
    expect(mockRecipes).not.toHaveBeenCalled();

    await press(pressable(tree, en.meals.recipes));

    expect(mockRecipes).toHaveBeenCalledTimes(1);
    expect(says(tree, en.recipesList.emptyTitle)).toBe(true);
    expect(says(tree, en.savedMeals.emptyTitle)).toBe(false);
    await press(buttonWithTitle(tree, en.recipesList.newRecipe)!);
    expect(router.push).toHaveBeenCalledWith('/food/new-recipe');
  });

  test('Recipes: a recipe shows with its own Log button', async () => {
    mockRecipes.mockResolvedValue([CHILI]);
    const tree = await renderMeals();
    await press(pressable(tree, en.meals.recipes));

    expect(says(tree, CHILI.name)).toBe(true);
    expect(buttonWithTitle(tree, en.recipesList.log)!.props.accessibilityLabel).toBe(`Log ${CHILI.name}`);
  });
});
