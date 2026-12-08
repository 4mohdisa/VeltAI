// Row 31: Summary (src/app/(tabs)/index.tsx). Pull to refresh reads food and gym again over the
// macros and streak a read already put on screen. The read in flight used to swap them for skeletons.
// Mounts the real screen over the real stores and hydration, with fetch stubbed and the clock fixed.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import type { ReactTestRenderer } from 'react-test-renderer';

import DashboardScreen from '@/app/(tabs)/index';
import { useFoodStore } from '@/lib/data/foodStore';
import { useGymStore } from '@/lib/data/gymStore';
import en from '@/lib/i18n/locales/en.json';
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

const json = (data: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => ({ data, error: null }) });

const FOOD_LOG = {
  id: 'f1', user_id: 'u1', date: TODAY, meal_type: 'Lunch', food_name: 'Rice', brand: '', barcode: null,
  calories: 420, protein: 37, carbs: 51, fat: 13, fibre: 4, serving_size: 100, serving_unit: 'g', quantity: 1,
  status: 'confirmed', created_at: `${TODAY}T01:00:00Z`,
};
const STREAK = {
  current_streak: 11, longest_streak: 11, total_days: 11, last_gym_date: TODAY, freeze_used: false, last_freeze_date: null,
};

const online = (url: string) => {
  if (url.includes('/api/food/logs')) return json([FOOD_LOG]);
  if (url.includes('/api/gym/streak')) return json(STREAK);
  return json([]);
};
let fetchMock: jest.Mock;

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

/** Pull to refresh with the given source's next read left in flight. */
const refreshWith = (tree: ReactTestRenderer, hangs: string) => {
  fetchMock.mockImplementation((url: string) => (url.includes(hangs) ? new Promise(() => undefined) : online(url)));
  const [scroll] = findAll(tree, (p) => typeof p.onRefresh === 'function');
  act(() => (scroll.props.onRefresh as () => void)());
};

const gymCard = (tree: ReactTestRenderer) => findAll(tree, (p) => typeof p.onLog === 'function');
const macroRows = (tree: ReactTestRenderer) => findAll(tree, (p) => Array.isArray(p.rows));
const streakLine = (tree: ReactTestRenderer) =>
  findAll(tree, (p) => p.children === en.dashboard.dayStreak_other.replace('{{count}}', '11'));

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 9, 0), doNotFake: ['setImmediate'] });
  useGymStore.getState().reset();
  useFoodStore.getState().reset();
  fetchMock = jest.fn(online);
  (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
});
afterEach(() => jest.useRealTimers());

test('a food read again keeps the macro rows already on screen', async () => {
  const tree = await renderSummary();
  expect(macroRows(tree).length).toBeGreaterThan(0);
  refreshWith(tree, '/api/food/logs');
  // Was 0: the skeleton stood in for the macro rows until the read ended.
  expect(macroRows(tree).length).toBeGreaterThan(0);
});

test('a gym read again keeps the streak already on screen', async () => {
  const tree = await renderSummary();
  expect(streakLine(tree).length).toBeGreaterThan(0);
  refreshWith(tree, '/api/gym/streak');
  // Was 0: the skeleton stood in for the streak until the read ended.
  expect(streakLine(tree).length).toBeGreaterThan(0);
});

test('a gym read again keeps the gym card already on screen', async () => {
  const tree = await renderSummary();
  expect(gymCard(tree).length).toBeGreaterThan(0);
  refreshWith(tree, '/api/gym/streak');
  // Was 0: the card left until the read ended.
  expect(gymCard(tree).length).toBeGreaterThan(0);
});

test('a first gym read still holds back the streak and the gym card', async () => {
  fetchMock.mockImplementation((url: string) => (url.includes('/api/gym/streak') ? new Promise(() => undefined) : online(url)));
  const tree = await renderSummary();
  expect(findAll(tree, (p) => p.accessibilityLabel === en.dashboard.streakLoading).length).toBeGreaterThan(0);
  expect(gymCard(tree)).toHaveLength(0);
});
