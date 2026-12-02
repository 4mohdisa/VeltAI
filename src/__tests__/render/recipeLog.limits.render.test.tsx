// My Meals, Recipes (src/components/food/RecipesList.tsx): logging servings of a
// recipe whose whole is over the server's per-entry bound sends nothing and says
// why; one exactly at the bound logs as before. Same setup as recipeLog.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import MealsScreen from '@/app/food/meals';
import { slotForNow } from '@/lib/data';
import { selectedFoodDate } from '@/lib/data/foodStore';
import type { Recipe } from '@/lib/api';
import en from '@/lib/i18n/locales/en.json';
import { useToastStore } from '@/components/display/toastStore';
import { act, findAll, renderScreen } from './helpers';

const mockList = jest.fn();
const mockLog = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ...jest.requireActual('@/lib/api').api,
    recipes: {
      list: (...args: unknown[]) => mockList(...args),
      log: (...args: unknown[]) => mockLog(...args),
    },
    foodLogs: { list: jest.fn().mockResolvedValue([]) },
    savedMeals: { list: jest.fn(async () => []) },
  },
}));

jest.mock('@/components/display', () => ({
  ...jest.requireActual('@/components/display'),
  SkeletonCard: () => null,
}));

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

/** Two servings in the whole recipe, so ten logged servings are five wholes. */
const recipe = (totalCalories: number): Recipe => ({
  id: 'r1',
  user_id: 'u1',
  name: 'Party Curry',
  description: null,
  total_calories: totalCalories,
  total_protein: 40,
  total_carbs: 30,
  total_fat: 20,
  total_fibre: 8,
  serving_count: 2,
  ingredients: [],
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
});

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

async function logTenServings(totalCalories: number) {
  mockList.mockResolvedValue([recipe(totalCalories)]);
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <MealsScreen />
    </SafeAreaProvider>,
  );
  await settle();
  act(() => {
    const recipesTab = findAll(tree, (p) => p.accessibilityLabel === 'Recipes' && p.accessibilityRole === 'button')[0];
    (recipesTab.props.onPress as () => void)();
  });
  await settle();
  act(() => {
    (findAll(tree, (p) => p.title === 'Log')[0].props.onPress as () => void)();
  });
  const stepper = findAll(tree, (p) => p.label === en.recipesList.servingsLabel && typeof p.onChange === 'function')[0];
  act(() => (stepper.props.onChange as (v: number) => void)(10));
  await act(async () => {
    const sheetLog = findAll(tree, (p) => p.title === 'Log');
    (sheetLog[sheetLog.length - 1].props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });
}

beforeEach(() => {
  mockList.mockReset();
  mockLog.mockReset().mockResolvedValue({ entries_created: 1 });
  useToastStore.getState().dismiss();
});

test('a log over the bound sends nothing and says why', async () => {
  await logTenServings(4001);
  expect(mockLog).not.toHaveBeenCalled();
  expect(useToastStore.getState().current).toMatchObject({ message: en.labelScan.amountTooLarge, tone: 'error' });
});

test('a log exactly at the bound is sent as before', async () => {
  await logTenServings(4000);
  expect(mockLog).toHaveBeenCalledWith('r1', 10, slotForNow(), selectedFoodDate());
});
