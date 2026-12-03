// Recipes (src/components/food/RecipesList.tsx): the per-serving kcal reads with the
// thousands separator, through formatNumber, as on the other food screens. It used to
// be a bare rounded number, so 1250 kcal read "1250". Same mocks as
// recipesList.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import { RecipesList } from '@/components/food/RecipesList';
import { api, type Recipe } from '@/lib/api';
import { formatNumber } from '@/lib/formatting';
import { act, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  useFocusEffect: (cb: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(cb, [cb]),
}));

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return { ...actual, api: { ...actual.api, recipes: { list: jest.fn(), log: jest.fn() } } };
});

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const FEAST: Recipe = {
  id: 'recipe-1',
  user_id: 'user-1',
  name: 'Feast',
  description: null,
  total_calories: 2500,
  total_protein: 120,
  total_carbs: 140,
  total_fat: 60,
  total_fibre: 40,
  serving_count: 2,
  ingredients: [],
  created_at: '2026-11-01T12:00:00Z',
  updated_at: '2026-11-01T12:00:00Z',
};

test('a 1250 kcal serving shows the thousands separator', async () => {
  (api.recipes.list as jest.Mock).mockResolvedValue([FEAST]);
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <RecipesList onNew={jest.fn()} />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  expect(formatNumber(1250)).toBe('1,250');
  expect(findAll(tree, (p) => p.children === '1,250 kcal / serving · Makes 2')).not.toHaveLength(0);
});
