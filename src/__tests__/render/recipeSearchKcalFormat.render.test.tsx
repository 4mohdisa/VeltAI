// PHASE4_ROWS.md row 31, round 1587: the new recipe ingredient search (src/app/food/new-recipe.tsx)
// printed an API hit's kcal per 100 g as it came, so 123.456 showed in full. It now shows the
// whole number the rest of the app shows. useFoodSearch is mocked at the data-module boundary,
// as in newRecipeSearchStates.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import NewRecipeScreen from '@/app/food/new-recipe';
import { useFoodSearch } from '@/lib/data';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, buttonWithTitle, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useFoodSearch: jest.fn(),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

afterEach(unmountAll);

test("an API hit's kcal per 100 g shows as a whole number", () => {
  jest.mocked(useFoodSearch).mockReturnValue({
    results: [{ name: 'Granola', kcalPer100: 123.456 }],
    recents: [],
    isLoading: false,
    error: null,
    refetch: jest.fn(),
  });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NewRecipeScreen />
    </SafeAreaProvider>,
  );
  act(() => {
    (buttonWithTitle(tree, en.newRecipe.addIngredient)!.props.onPress as () => void)();
  });
  act(() => {
    const field = findAll(tree, (p) => p.accessibilityLabel === en.addMenu.searchFoods && typeof p.onChangeText === 'function')[0];
    (field.props.onChangeText as (v: string) => void)('granola');
  });
  const text = allText(tree);
  expect({ whole: text.includes('123 kcal / 100g'), raw: text.includes('123.456') }).toEqual({ whole: true, raw: false });
});
