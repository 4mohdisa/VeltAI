// Row 31: Gym tab streak strip (src/app/(tabs)/gym.tsx). When the first gym read fails the
// store still holds its dev seed (a 13-day streak), which used to show under the "couldn't load"
// notice as the user's streak. Summary shows only its notice then; the Gym tab now matches.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import type { ReactTestRenderer } from 'react-test-renderer';

import GymLogScreen from '@/app/(tabs)/gym';
import { useGymStore } from '@/lib/data/gymStore';
import en from '@/lib/i18n/locales/en.json';
import { mockStreak } from '@/lib/mock/data';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonList: () => null,
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
  usePathname: () => '/(tabs)/gym',
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const json = (data: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => ({ data, error: null }) });
// A 4xx is not retried, so the failure lands at once.
const badRequest = () => Promise.resolve({ ok: false, status: 400, json: async () => ({ data: null, error: 'Bad request' }) });

const STREAK = {
  current_streak: 5,
  longest_streak: 9,
  total_days: 9,
  last_gym_date: '2026-11-19',
  freeze_used: false,
  last_freeze_date: null,
};

const down = { gym: false };
const online = (url: string) => {
  if (url.includes('/api/gym/streak')) return down.gym ? badRequest() : json(STREAK);
  if (url.includes('/api/gym/patterns')) return json(null);
  if (url.includes('/api/gym/today')) return json(null);
  return json([]);
};
let fetchMock: jest.Mock;

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

const renderGym = async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GymLogScreen />
    </SafeAreaProvider>,
  );
  await settle();
  await settle();
  return tree;
};

// The streak strip card, by any of its labels; the month calendar's day digits use the same text style.
const isStripLabel = (label: unknown) =>
  typeof label === 'string' &&
  (label.startsWith('Streak detail.') || label === en.dashboard.streakLoading || label === en.dashboard.streakLoadError);
const strip = (tree: ReactTestRenderer) => findAll(tree, (p) => typeof p.onPress === 'function' && isStripLabel(p.accessibilityLabel));
const stripCount = (tree: ReactTestRenderer, n: number) =>
  strip(tree).flatMap((card) => card.findAll((c) => c.props.variant === 'statSmall' && c.props.children === n));

jest.useFakeTimers({ doNotFake: ['setImmediate'] }).setSystemTime(new Date(2026, 10, 20, 9, 0, 0));

beforeEach(() => {
  useGymStore.getState().reset();
  down.gym = false;
  fetchMock = jest.fn(online);
  (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
});

test('a failed first read shows the notice and none of the seeded streak', async () => {
  down.gym = true;
  const tree = await renderGym();
  expect(findAll(tree, (p) => p.message === en.gym.loadFailed).length).toBeGreaterThan(0);
  expect(strip(tree).length).toBeGreaterThan(0);
  // Was 1: the seed's 13 stood under the notice as the user's streak.
  expect(stripCount(tree, mockStreak.current)).toHaveLength(0);
  expect(findAll(tree, (p) => isStripLabel(p.accessibilityLabel) && String(p.accessibilityLabel).includes(String(mockStreak.current)))).toHaveLength(0);
});

test('a first read that lands shows the real streak', async () => {
  const tree = await renderGym();
  expect(stripCount(tree, STREAK.current_streak).length).toBeGreaterThan(0);
});

test('a pull to refresh after a read has landed keeps the real streak on screen', async () => {
  const tree = await renderGym();
  fetchMock.mockImplementation((url: string) => (url.includes('/api/gym/streak') ? new Promise(() => undefined) : online(url)));
  const [scroll] = findAll(tree, (p) => typeof p.onRefresh === 'function');
  act(() => (scroll.props.onRefresh as () => void)());
  expect(stripCount(tree, STREAK.current_streak).length).toBeGreaterThan(0);
});
