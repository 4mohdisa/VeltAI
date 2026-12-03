// Saved meals (src/components/food/SavedMealsList.tsx) opened cold from lume://food/meals
// has no tab under it to move the day on at midnight. Left open across midnight, Log now
// logs to the new day; a past day the user chose on the Food tab stays chosen. The clock
// is fixed; the api is mocked as in savedMealsLog.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import { SavedMealsList } from '@/components/food/SavedMealsList';
import { useFoodStore } from '@/lib/data/foodStore';
import type { SavedMeal } from '@/lib/api';
import { act, buttonWithTitle, renderScreen } from './helpers';

const mockLog = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ...jest.requireActual('@/lib/api').api,
    savedMeals: { list: jest.fn(async () => [mockMeal]), log: (...args: unknown[]) => mockLog(...args) },
    foodLogs: { list: jest.fn().mockResolvedValue([]) },
  },
}));

jest.mock('@/components/display', () => ({
  ...jest.requireActual('@/components/display'),
  SkeletonCard: () => null,
}));

jest.mock('expo-router', () => ({
  useFocusEffect: (cb: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(cb, [cb]),
}));

const mockMeal: SavedMeal = {
  id: 'm1',
  user_id: 'u1',
  name: 'Breakfast bowl',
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
  created_at: '2026-01-01T00:00:00.000Z',
};

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

/** Opens the list, moves the clock past midnight, presses Log now and returns the day sent. */
async function dayLoggedAfterMidnight() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <SavedMealsList />
    </SafeAreaProvider>,
  );
  await settle();
  jest.setSystemTime(new Date(2026, 8, 14, 0, 10, 0));
  await act(async () => {
    (buttonWithTitle(tree, 'Log now')!.props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });
  return mockLog.mock.calls[0][2] as string;
}

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 8, 13, 23, 50, 0), doNotFake: ['setImmediate'] });
  useFoodStore.getState().reset();
  mockLog.mockReset().mockResolvedValue({ created: 1 });
});

afterEach(() => jest.useRealTimers());

test('opened on today and left open past midnight, Log now logs to the new day', async () => {
  expect(await dayLoggedAfterMidnight()).toBe('2026-09-14');
});

test('a past day chosen on the Food tab stays the day logged to', async () => {
  useFoodStore.getState().setSelectedDate('2026-09-10');
  expect(await dayLoggedAfterMidnight()).toBe('2026-09-10');
});
