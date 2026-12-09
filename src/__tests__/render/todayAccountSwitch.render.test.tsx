// Row 31: Summary (src/app/(tabs)/index.tsx) with the streak and macros read, then another
// account signs in while the screen stays mounted. The first account's reads used to count
// as held, so the streak and macro rows the stores hold before a read (the seed) showed as
// the second account's until its own reads landed. Mounts the real screen over the real stores, hooks and offline
// queue, with fetch stubbed and the clock fixed, as in todayEnergyCardsKeepRows.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import DashboardScreen from '@/app/(tabs)/index';
import { useFoodStore } from '@/lib/data/foodStore';
import { useGymStore } from '@/lib/data/gymStore';
import i18n from '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));
jest.mock('@/components/ai', () => ({ MorningBriefCard: () => null }));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonCard: () => null }));
jest.mock('@/components/display/StreakFlame', () => ({ StreakFlame: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const TODAY = '2026-11-30';
const FOOD = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-000020261130',
  user_id: 'user-a',
  date: TODAY,
  meal_type: 'Lunch',
  food_name: 'Pasta',
  quantity: 100,
  unit: 'g',
  calories: 480,
  protein: 32,
  carbs: 46,
  fat: 16,
  fibre: 5,
  source: 'manual',
  status: 'confirmed',
  created_at: `${TODAY}T02:00:00Z`,
};
const STREAK = { current_streak: 3, longest_streak: 3, total_days: 3, last_gym_date: TODAY, freeze_used: false, last_freeze_date: null };

const json = (data: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => ({ data, error: null }) });
/** The second account's reads stay in flight while this is true. */
let readsHang: boolean;
/** What the food log read answers. */
let food: (typeof FOOD)[];
let tree: ReturnType<typeof renderScreen>;

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};
const screen = () => (
  <SafeAreaProvider initialMetrics={METRICS}>
    <DashboardScreen />
  </SafeAreaProvider>
);
/** The streak line with any count on it. */
const streakSuffix = i18n.t('dashboard.dayStreak', { count: 3 }).replace('3', '');
const streakShown = () =>
  findAll(tree, (p) => typeof p.accessibilityLabel === 'string' && p.accessibilityLabel.endsWith(streakSuffix)).length > 0;
const streakLoading = () => findAll(tree, (p) => p.accessibilityLabel === en.dashboard.streakLoading).length > 0;
const macroRows = () => findAll(tree, (p) => Array.isArray(p.rows)).length > 0;
/** The protein figure on the macro rows, when they show. */
const proteinShown = () => findAll(tree, (p) => Array.isArray(p.rows)).map((n) => (n.props.rows as { consumed: number | null }[])[0].consumed);

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 9, 0), doNotFake: ['setImmediate'] });
  useGymStore.getState().reset();
  useFoodStore.getState().reset();
  await setQueueAccount('user-a');
  readsHang = false;
  food = [FOOD];
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string) => {
    if (readsHang) return new Promise(() => undefined);
    const { pathname } = new URL(url);
    if (pathname === '/api/gym/streak') return json(STREAK);
    if (pathname === '/api/food/logs') return json(food);
    if (pathname === '/api/energy-balance/week') return json({ days: [], weekly_average_in: 0, weekly_average_out: 0, weekly_net: 0 });
    return json([]);
  });
});
afterEach(async () => {
  act(() => tree.unmount());
  await setQueueAccount(null);
  jest.useRealTimers();
});

test('after an account switch the streak and macros wait for the new account, not the last one', async () => {
  tree = renderScreen(screen());
  await settle();
  await settle();
  expect(streakShown()).toBe(true);
  expect(macroRows()).toBe(true);

  readsHang = true;
  await act(() => setQueueAccount('user-b'));
  act(() => tree.update(screen())); // a fresh element, so React does not skip the render
  await settle();

  // Was a 13 day streak and macro rows: the stores' seed, shown as the second account's.
  expect(streakShown()).toBe(false);
  expect(streakLoading()).toBe(true);
  expect(macroRows()).toBe(false);
});

test('macros held across midnight for one account never show for the next', async () => {
  jest.setSystemTime(new Date(2026, 10, 30, 23, 50));
  tree = renderScreen(screen());
  await settle();
  await settle();
  expect(proteinShown()).toEqual([32]);

  // One second into the new day its read is in flight, and the rows hold the last read.
  readsHang = true;
  await act(async () => {
    await jest.advanceTimersByTimeAsync(10 * 60_000 + 1000);
  });
  expect(proteinShown()).toEqual([32]);

  await act(() => setQueueAccount('user-b'));
  act(() => tree.update(screen()));
  await settle();
  expect(macroRows()).toBe(false);

  readsHang = false;
  food = [{ ...FOOD, id: 'bbbbbbbb-bbbb-4bbb-8bbb-000020261201', user_id: 'user-b', date: '2026-12-01', protein: 7 }];
  const [scroll] = findAll(tree, (p) => typeof p.onRefresh === 'function');
  act(() => (scroll.props.onRefresh as () => void)());
  await settle();
  await settle();
  expect(proteinShown()).toEqual([7]);
});
