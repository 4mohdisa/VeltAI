// Summary (src/app/(tabs)/index.tsx): the food and gym reads fail on their own.
// A failed food read shows the Macros card's error only; a failed gym read shows
// the streak's and the gym card's. Each loads and retries on its own too. Mounts the real screen over the real stores and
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

let fetchMock: jest.Mock;
const reads = (path: string) => fetchMock.mock.calls.filter(([url]) => url.includes(path)).length;
/** How often each source was read. Workouts reads /api/gym/sessions too, so the streak counts gym reads. */
const readCounts = () => ({ food: reads('/api/food/logs'), gym: reads('/api/gym/streak') });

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
const isMacrosSkeleton = (p: Record<string, unknown>) => p.width === '100%' && p.height === 168;
const macrosLoading = (tree: ReactTestRenderer) => findAll(tree, isMacrosSkeleton).length > 0;
const tryAgain = (tree: ReactTestRenderer, message: string) => {
  const [notice] = findAll(tree, (p) => p.message === message);
  const retry = notice.find((n) => n.props.accessibilityLabel === en.common.tryAgain && typeof n.props.onPress === 'function');
  act(() => (retry.props.onPress as () => void)());
};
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
  fetchMock = jest.fn((url: string) => {
    if (url.includes('/api/food/logs')) return down.food ? failed() : json([FOOD_LOG]);
    if (url.includes('/api/gym/streak')) return down.gym ? failed() : json(STREAK);
    if (url.includes('/api/gym/sessions')) return down.gym ? failed() : json([SESSION]);
    return json([]);
  });
  (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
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

test('food is slow: the gym card and the streak show while the macros still load', async () => {
  let answer: () => void = () => undefined;
  const online = fetchMock.getMockImplementation();
  fetchMock.mockImplementation((url: string) =>
    url.includes('/api/food/logs') ? new Promise((resolve) => (answer = () => resolve(json([FOOD_LOG])))) : online?.(url),
  );
  const tree = await renderSummary();
  expectGymShown(tree);
  expect(macrosLoading(tree)).toBe(true);
  expect(proteinEaten(tree)).toBeUndefined();

  answer();
  await settle();
  expect(macrosLoading(tree)).toBe(false);
  expectFoodShown(tree);
});

test('Try again on the macros reads food only, and the gym card stays', async () => {
  down.food = true;
  const tree = await renderSummary();
  const before = readCounts();
  down.food = false;
  tryAgain(tree, en.nutrition.macrosLoadFailed);
  // The failed notice stays while the read runs again; the skeleton is for a first read.
  expect(findAll(tree, (p) => p.message === en.nutrition.macrosLoadFailed && p.busy === true)).toHaveLength(1);
  expect(macrosLoading(tree)).toBe(false);
  expectGymShown(tree);

  await settle();
  expect(readCounts()).toEqual({ food: before.food + 1, gym: before.gym });
  expectGymShown(tree);
  expectFoodShown(tree);
});

test.each([
  ['the gym card', en.gym.loadFailed],
  ['the streak', en.dashboard.streakLoadError],
])('Try again on %s reads gym only, and the macros stay', async (_where, message) => {
  down.gym = true;
  const tree = await renderSummary();
  const before = readCounts();
  down.gym = false;
  tryAgain(tree, message);
  expect(macrosLoading(tree)).toBe(false);
  expectFoodShown(tree);

  await settle();
  expect(readCounts()).toEqual({ food: before.food, gym: before.gym + 1 });
  expectGymShown(tree);
  expectFoodShown(tree);
});

describe('while Try again reads', () => {
  const noticeWith = (tree: ReactTestRenderer, message: string) => findAll(tree, (p) => p.message === message && typeof p.busy === 'boolean');
  const tryAgainIn = (notice: ReactTestRenderer['root']) =>
    notice.findAll((n) => n.props.accessibilityLabel === en.common.tryAgain && typeof n.props.onPress === 'function');
  const spinnersIn = (notice: ReactTestRenderer['root'], label: string) => notice.findAll((n) => n.props.accessibilityLabel === label);

  test.each([
    ['the streak', 'gym', ['/api/gym/streak', '/api/gym/sessions'], en.dashboard.streakLoadError, en.dashboard.streakLoading],
    ['the macros', 'food', ['/api/food/logs'], en.nutrition.macrosLoadFailed, en.nutrition.macrosLoadFailed],
    ['the gym card', 'gym', ['/api/gym/streak', '/api/gym/sessions'], en.gym.loadFailed, en.gym.loadFailed],
  ] as const)('%s notice stays with a spinner and no Try again, which returns when the read fails again', async (_where, source, paths, failedText, busyText) => {
    down[source] = true;
    const tree = await renderSummary();
    const [shown] = noticeWith(tree, failedText);
    expect(shown.props.busy).toBe(false);
    expect(tryAgainIn(shown).length).toBeGreaterThan(0);
    expect(spinnersIn(shown, busyText)).toHaveLength(0);

    const landings: (() => void)[] = [];
    const online = fetchMock.getMockImplementation();
    fetchMock.mockImplementation((url: string) =>
      paths.some((path) => url.includes(path)) ? new Promise((resolve) => landings.push(() => resolve(failed()))) : online?.(url),
    );
    act(() => (tryAgainIn(shown)[0].props.onPress as () => void)());
    await settle();

    const [reading] = noticeWith(tree, busyText);
    expect(reading.props.busy).toBe(true);
    expect(spinnersIn(reading, busyText).length).toBeGreaterThan(0);
    expect(tryAgainIn(reading)).toHaveLength(0);

    await act(async () => landings.forEach((land) => land()));
    await settle();
    await settle();
    const [again] = noticeWith(tree, failedText);
    expect(again.props.busy).toBe(false);
    expect(spinnersIn(again, busyText)).toHaveLength(0);
    expect(tryAgainIn(again).length).toBeGreaterThan(0);
  });
});
