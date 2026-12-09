// Row 31: Summary (src/app/(tabs)/index.tsx). Pull to refresh reads the energy week again over
// the Energy balance and This week cards a read already filled. The read in flight used to swap
// both for skeletons. Mounts the real screen over the real stores and hooks, with fetch stubbed
// and the clock fixed, as in todayKeepsRows.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import type { ReactTestRenderer } from 'react-test-renderer';

import DashboardScreen from '@/app/(tabs)/index';
import { lastNDates } from '@/lib/data/energyRange';
import { useFoodStore } from '@/lib/data/foodStore';
import { useGymStore } from '@/lib/data/gymStore';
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
const WEEK = '/api/energy-balance/week';

const json = (data: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => ({ data, error: null }) });
// Seven days ending today; today's 1,510 eaten is the figure both cards draw from.
const ENERGY_WEEK = {
  days: lastNDates(TODAY, 7).map((date) => ({
    date,
    calories_in: date === TODAY ? 1510 : 1800,
    calories_out_bmr: 1600,
    calories_out_exercise: 0,
    calories_out_total: 1600,
    net_balance: (date === TODAY ? 1510 : 1800) - 1600,
    target: 2000,
    variance: -200,
    status: 'deficit',
  })),
  weekly_average_in: 1759,
  weekly_average_out: 1600,
  weekly_net: 159,
};
const STREAK = { current_streak: 3, longest_streak: 3, total_days: 3, last_gym_date: TODAY, freeze_used: false, last_freeze_date: null };

const online = (url: string) => {
  if (url.includes(WEEK)) return json(ENERGY_WEEK);
  if (url.includes('/api/gym/streak')) return json(STREAK);
  return json([]);
};
let fetchMock: jest.Mock;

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
async function renderSummary() {
  const tree = renderScreen(screen());
  await settle();
  await settle();
  return tree;
}

/** The two energy cards: each takes the energy unit and a loading flag. */
const energyCards = (tree: ReactTestRenderer) => findAll(tree, (p) => 'energyUnit' in p && 'loading' in p && 'error' in p);
const cardsLoading = (tree: ReactTestRenderer) => energyCards(tree).map((c) => c.props.loading);
const showsToday = (tree: ReactTestRenderer) => findAll(tree, (p) => [p.children].flat().join('') === '1,510').length > 0;

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 9, 0), doNotFake: ['setImmediate'] });
  useGymStore.getState().reset();
  useFoodStore.getState().reset();
  fetchMock = jest.fn(online);
  (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
});
afterEach(() => jest.useRealTimers());

test('an energy read again keeps both energy cards already on screen', async () => {
  const tree = await renderSummary();
  expect(cardsLoading(tree)).toEqual([false, false]);
  expect(showsToday(tree)).toBe(true);

  fetchMock.mockImplementation((url: string) => (url.includes(WEEK) ? new Promise(() => undefined) : online(url)));
  const [scroll] = findAll(tree, (p) => typeof p.onRefresh === 'function');
  act(() => (scroll.props.onRefresh as () => void)());
  act(() => tree.update(screen())); // a fresh element, so React does not skip the render
  await settle();

  // Was [true, true] and no figure: the skeletons stood in for both cards until the read ended.
  expect(cardsLoading(tree)).toEqual([false, false]);
  expect(showsToday(tree)).toBe(true);
});

test('a first energy read still shows both cards loading', async () => {
  fetchMock.mockImplementation((url: string) => (url.includes(WEEK) ? new Promise(() => undefined) : online(url)));
  const tree = await renderSummary();
  expect(cardsLoading(tree)).toEqual([true, true]);
  expect(showsToday(tree)).toBe(false);
});
