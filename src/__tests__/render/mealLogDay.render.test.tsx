// PHASE4_ROWS.md row 31, round 1636: a saved meal or recipe logged from My Meals
// (src/components/food/SavedMealsList.tsx, RecipesList.tsx) is sent with the day the Food tab shows.
// Past midnight with nothing else moving the day on, the list moves a Food tab that was showing today
// to the new day itself, and logs there; a day the user picked stays picked. Clock in Australia/Adelaide.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import { RecipesList } from '@/components/food/RecipesList';
import { SavedMealsList } from '@/components/food/SavedMealsList';
import { api, type Recipe, type SavedMeal } from '@/lib/api';
import { useFoodStore } from '@/lib/data/foodStore';
import { runZone, setClock } from '../helpers/localDateCases';
import { act, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));
jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));
jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return {
    ...actual,
    api: {
      ...actual.api,
      savedMeals: { list: jest.fn(), log: jest.fn() },
      recipes: { list: jest.fn(), log: jest.fn() },
      foodLogs: { list: jest.fn().mockResolvedValue([]) },
    },
  };
});

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
/** 23:59 on Mon 15 Jun and 00:01 on Tue 16 Jun 2026, Adelaide time. */
const LATE_MON = '2026-06-15T14:29:00.000Z';
const EARLY_TUE = '2026-06-15T14:31:00.000Z';

const BOWL: SavedMeal = {
  id: 'meal-1',
  user_id: 'user-1',
  name: 'Bowl',
  meal_type: 'breakfast',
  total_calories: 420,
  total_protein: 28,
  total_carbs: 45,
  total_fat: 12,
  total_fibre: 6,
  items: [],
  logged_count: 2,
  last_logged: null,
  auto_generated: false,
  created_at: '2026-01-01T00:00:00Z',
};
const CHILI: Recipe = {
  id: 'recipe-1',
  user_id: 'user-1',
  name: 'Chili',
  description: null,
  total_calories: 1600,
  total_protein: 120,
  total_carbs: 140,
  total_fat: 60,
  total_fibre: 40,
  serving_count: 4,
  ingredients: [],
  created_at: '2026-11-01T12:00:00Z',
  updated_at: '2026-11-01T12:00:00Z',
};

type Tree = ReturnType<typeof renderScreen>;
const settle = () => act(async () => void (await new Promise((r) => setImmediate(r))));
const press = async (tree: Tree, match: (p: Record<string, unknown>) => boolean) => {
  await act(async () => (findAll(tree, (p) => match(p) && typeof p.onPress === 'function')[0].props.onPress as () => void)());
  await settle();
};

/** Each list, how it is logged, and the day its log call was sent with. */
const LISTS = [
  {
    name: 'a saved meal',
    load: () => jest.mocked(api.savedMeals.list).mockResolvedValue([BOWL]),
    render: () => <SavedMealsList />,
    log: (tree: Tree) => press(tree, (p) => p.accessibilityLabel === 'Log Bowl'),
    sentDay: () => jest.mocked(api.savedMeals.log).mock.calls[0][2],
  },
  {
    name: 'a recipe',
    load: () => jest.mocked(api.recipes.list).mockResolvedValue([CHILI]),
    render: () => <RecipesList onNew={jest.fn()} />,
    log: async (tree: Tree) => {
      await press(tree, (p) => p.accessibilityLabel === 'Log Chili');
      await press(tree, (p) => p.title === 'Log' && p.accessibilityLabel === undefined);
    },
    sentDay: () => jest.mocked(api.recipes.log).mock.calls[0][3],
  },
];

beforeEach(() => {
  jest.mocked(api.savedMeals.log).mockReset().mockResolvedValue({ entries_created: 1 });
  jest.mocked(api.recipes.log).mockReset().mockResolvedValue({ entries_created: 1 });
});

afterEach(() => {
  unmountAll();
  jest.useRealTimers();
});

test('runs in Australia/Adelaide', () => {
  expect(runZone()).toBe('Australia/Adelaide');
});

describe.each(LISTS)('$name logged from My Meals', ({ load, render, log, sentDay }) => {
  /** The Food tab opened on today at `openedAt`, then My Meals at `now`, with `picked` chosen if given. */
  async function openAt(openedAt: string, now: string, picked?: string) {
    setClock(openedAt);
    useFoodStore.getState().reset();
    if (picked) useFoodStore.getState().setSelectedDate(picked);
    jest.setSystemTime(new Date(now));
    load();
    const tree = renderScreen(<SafeAreaProvider initialMetrics={METRICS}>{render()}</SafeAreaProvider>);
    await settle();
    return tree;
  }

  test('while the Food tab shows today, it is sent for today', async () => {
    await log(await openAt(LATE_MON, LATE_MON));
    expect(sentDay()).toBe('2026-06-15');
  });

  test('past midnight, it is sent for the new day, which the Food tab now shows', async () => {
    await log(await openAt(LATE_MON, EARLY_TUE));
    expect(sentDay()).toBe('2026-06-16');
    expect(useFoodStore.getState().selectedDate).toBe('2026-06-16');
  });

  test('past midnight, a day the user picked stays the day it is sent for', async () => {
    await log(await openAt(LATE_MON, EARLY_TUE, '2026-06-13'));
    expect(sentDay()).toBe('2026-06-13');
  });
});
