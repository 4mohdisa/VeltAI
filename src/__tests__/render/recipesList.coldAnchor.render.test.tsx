// Recipes (src/components/food/RecipesList.tsx) opened cold from lume://food/meals has no
// tab under it to move the day on at midnight. Left open across midnight, the Log sheet
// logs to the new day; a past day the user chose on the Food tab stays chosen. The clock
// is fixed as in savedMealsList.coldAnchor.render.test.tsx; the api is mocked as in
// recipesList.kcalFormat.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import { RecipesList } from '@/components/food/RecipesList';
import { useFoodStore } from '@/lib/data/foodStore';
import { api, type Recipe } from '@/lib/api';
import { act, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  useFocusEffect: (cb: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(cb, [cb]),
}));

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return {
    ...actual,
    api: { ...actual.api, recipes: { list: jest.fn(), log: jest.fn() }, foodLogs: { list: jest.fn().mockResolvedValue([]) } },
  };
});

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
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

const log = api.recipes.log as jest.Mock;

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

/** Opens the list, moves the clock past midnight, logs one serving and returns the day sent. */
async function dayLoggedAfterMidnight() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <RecipesList onNew={jest.fn()} />
    </SafeAreaProvider>,
  );
  await settle();
  jest.setSystemTime(new Date(2026, 8, 14, 0, 10, 0));
  await act(async () => (findAll(tree, (p) => p.title === 'Log')[0].props.onPress as () => void)());
  await act(async () => {
    const logButtons = findAll(tree, (p) => p.title === 'Log');
    (logButtons[logButtons.length - 1].props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });
  return log.mock.calls[0][3] as string;
}

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 8, 13, 23, 50, 0), doNotFake: ['setImmediate'] });
  useFoodStore.getState().reset();
  (api.recipes.list as jest.Mock).mockResolvedValue([CHILI]);
  log.mockReset().mockResolvedValue({ created: 1 });
});

afterEach(() => jest.useRealTimers());

test('opened on today and left open past midnight, Log logs to the new day', async () => {
  expect(await dayLoggedAfterMidnight()).toBe('2026-09-14');
});

test('a past day chosen on the Food tab stays the day logged to', async () => {
  useFoodStore.getState().setSelectedDate('2026-09-10');
  expect(await dayLoggedAfterMidnight()).toBe('2026-09-10');
});
