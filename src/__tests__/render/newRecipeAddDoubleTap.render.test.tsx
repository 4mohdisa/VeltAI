// New Recipe (src/app/food/new-recipe.tsx): a second tap on "Add to recipe" before the next
// render adds the food once. Both taps used to read the same open quantity step, so the
// ingredient was listed, and saved, twice. Mocks as newRecipeIngredientsSave.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import NewRecipeScreen from '@/app/food/new-recipe';
import { useFoodSearch } from '@/lib/data';
import en from '@/lib/i18n/locales/en.json';
import type { FoodResult } from '@/lib/mock/data';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ...jest.requireActual('@/lib/api').api,
    recipes: { list: () => Promise.resolve([]), create: jest.fn() },
  },
}));

jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useFoodSearch: jest.fn(),
}));

const OATS: FoodResult = { name: 'Oats', kcalPer100: 389, protein: 16.9, carbs: 66.3, fat: 6.9, fibre: 10.6 };
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

test('two taps on Add to recipe in one moment add the food once', () => {
  (useFoodSearch as jest.Mock).mockReturnValue({ results: [], recents: [OATS], isLoading: false, error: null, refetch: jest.fn() });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NewRecipeScreen />
    </SafeAreaProvider>,
  );
  act(() => (buttonWithTitle(tree, 'Add ingredient')!.props.onPress as () => void)());
  act(() => (findAll(tree, (p) => p.accessibilityLabel === `Add ${OATS.name}`)[0].props.onPress as () => void)());
  act(() => (findAll(tree, (p) => p.accessibilityLabel === 'Quantity in grams')[0].props.onChangeText as (v: string) => void)('40'));

  const add = buttonWithTitle(tree, 'Add to recipe')!.props.onPress as () => void;
  act(() => {
    add();
    add();
  });

  // Was 2: the second tap listed Oats again.
  const rows = new Set(findAll(tree, (p) => p.confirmTitle === en.food.removeTitle.replace('{{name}}', OATS.name)).map((n) => n.props.onDelete));
  expect(rows.size).toBe(1);
});
