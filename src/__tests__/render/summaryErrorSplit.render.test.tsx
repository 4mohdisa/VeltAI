// Summary (src/app/(tabs)/index.tsx): the food and gym reads fail on their own.
// A failed food read shows the Macros card's error only; a failed gym read shows
// the streak's and the gym card's. Mounts the real screen over the real stores and
// hydration, with fetch stubbed and the clock fixed.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import type { ReactTestRenderer } from 'react-test-renderer';

import DashboardScreen from '@/app/(tabs)/index';
import { useFoodStore } from '@/lib/data/foodStore';
import { useGymStore } from '@/lib/data/gymStore';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen, tapHost } from './helpers';

jest.mock('@/components/ai', () => ({ MorningBriefCard: () => null }));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonCard: () => null }));
jest.mock('@/components/display/StreakFlame', () => ({ StreakFlame: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const TODAY = '2026-11-30';

const json = (data: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => ({ data, error: null }) });
// A 4xx is not retried (src/lib/api.ts retries only network errors and 5xx), so the failure lands at once.
const failed = () => Promise.resolve({ ok: false, status: 400, json: async () => ({ data: null, error: 'Bad request' }) });

const FOOD_LOG = {
  id: 'f1', user_id: 'u1', date: TODAY, meal_type: 'Lunch', food_name: 'Rice', brand: '', barcode: null,
  calories: 420, protein: 37, carbs: 51, fat: 13, fibre: 4, serving_size: 100, serving_unit: 'g', quantity: 1,
  status: 'confirmed', created_at: `${TODAY}T01:00:00Z`,
};
const SESSION = {
  id: 's1', user_id: 'u1', date: TODAY, name: 'Push day', notes: null, duration_minutes: 42, created_at: `${TODAY}T01:00:00Z`,
};
const STREAK = {
  current_streak: 11, longest_streak: 11, total_days: 11, last_gym_date: TODAY, freeze_used: false, last_freeze_date: null,
};

const down = { food: false, gym: false };

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

async function renderSummary() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <DashboardScreen />
    </SafeAreaProvider>,
  );
  await settle();
  await settle();
  return tree;
}

const hasText = (tree: ReactTestRenderer, text: string) => findAll(tree, (p) => p.children === text).length > 0;
const hasStreak = (tree: ReactTestRenderer) => hasText(tree, en.dashboard.dayStreak_other.replace('{{count}}', '11'));
const gymCard = (tree: ReactTestRenderer) =>
  findAll(tree, (p) => typeof p.onLog === 'function').map((n) => ({ logged: n.props.logged, durationMin: n.props.durationMin }))[0];
const proteinEaten = (tree: ReactTestRenderer) => {
  const [macros] = findAll(tree, (p) => Array.isArray(p.rows));
  return (macros?.props.rows as { macroKey: string; consumed: number }[] | undefined)?.find((r) => r.macroKey === 'Protein')?.consumed;
};

const expectGymShown = (tree: ReactTestRenderer) => {
  expect(gymCard(tree)).toEqual({ logged: true, durationMin: 42 });
  expect(hasStreak(tree)).toBe(true);
  expect(hasText(tree, en.gym.loadFailed)).toBe(false);
  expect(hasText(tree, en.dashboard.streakLoadError)).toBe(false);
};
const expectFoodShown = (tree: ReactTestRenderer) => {
  expect(proteinEaten(tree)).toBe(37);
  expect(hasText(tree, en.nutrition.macrosLoadFailed)).toBe(false);
};

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 9, 0), doNotFake: ['setImmediate'] });
  useGymStore.getState().reset();
  useFoodStore.getState().reset();
  Object.assign(down, { food: false, gym: false });
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string) => {
    if (url.includes('/api/food/logs')) return down.food ? failed() : json([FOOD_LOG]);
    if (url.includes('/api/gym/streak')) return down.gym ? failed() : json(STREAK);
    if (url.includes('/api/gym/sessions')) return down.gym ? failed() : json([SESSION]);
    return json([]);
  });
});
afterEach(() => jest.useRealTimers());

test('both load: the gym card, the streak and the macros all show', async () => {
  const tree = await renderSummary();
  expectGymShown(tree);
  expectFoodShown(tree);
});

test('only food fails: the macros say so, the gym card keeps the workout length', async () => {
  down.food = true;
  const tree = await renderSummary();
  expectGymShown(tree);
  expect(hasText(tree, en.nutrition.macrosLoadFailed)).toBe(true);
  expect(proteinEaten(tree)).toBeUndefined();

  down.food = false;
  tapHost(tree, en.common.tryAgain);
  await settle();
  await settle();
  expectGymShown(tree);
  expectFoodShown(tree);
});

test('only gym fails: the streak and the gym card say so, the macros keep their totals', async () => {
  down.gym = true;
  const tree = await renderSummary();
  expectFoodShown(tree);
  expect(hasText(tree, en.gym.loadFailed)).toBe(true);
  expect(hasText(tree, en.dashboard.streakLoadError)).toBe(true);
  expect(hasStreak(tree)).toBe(false);
  expect(gymCard(tree)).toBeUndefined();
});

test('both fail: each says so', async () => {
  Object.assign(down, { food: true, gym: true });
  const tree = await renderSummary();
  expect(hasText(tree, en.nutrition.macrosLoadFailed)).toBe(true);
  expect(hasText(tree, en.gym.loadFailed)).toBe(true);
  expect(gymCard(tree)).toBeUndefined();
});
