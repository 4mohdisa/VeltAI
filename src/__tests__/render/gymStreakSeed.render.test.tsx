// Row 31: Gym tab streak strip (src/app/(tabs)/gym.tsx). Until the first gym read lands the
// store holds its dev seed (a 13-day streak), which used to show as the user's streak while the
// read ran. Once a read lands, a pull to refresh keeps that streak on screen.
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

const STREAK = {
  current_streak: 5,
  longest_streak: 9,
  total_days: 9,
  last_gym_date: '2026-11-19',
  freeze_used: false,
  last_freeze_date: null,
};

let answerStreak: () => void = () => undefined;
const online = (url: string) => {
  if (url.includes('/api/gym/streak')) return json(STREAK);
  if (url.includes('/api/gym/patterns')) return json(null);
  if (url.includes('/api/gym/today')) return json(null);
  return json([]);
};
const streakHeld = (url: string) =>
  url.includes('/api/gym/streak') ? new Promise((resolve) => (answerStreak = () => resolve(json(STREAK)))) : online(url);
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
  return tree;
};

// The streak strip card, by any of its labels; the month calendar's day digits use the same variant.
const isStripLabel = (label: unknown) =>
  typeof label === 'string' &&
  (label.startsWith('Streak detail.') || label === en.dashboard.streakLoading || label === en.dashboard.streakLoadError);
const strip = (tree: ReactTestRenderer) => findAll(tree, (p) => typeof p.onPress === 'function' && isStripLabel(p.accessibilityLabel));
const streakCount = (tree: ReactTestRenderer, n: number) =>
  strip(tree).flatMap((card) => card.findAll((c) => c.props.variant === 'statSmall' && c.props.children === n));

jest.useFakeTimers({ doNotFake: ['setImmediate'] }).setSystemTime(new Date(2026, 10, 20, 9, 0, 0));

beforeEach(() => {
  useGymStore.getState().reset();
  fetchMock = jest.fn(streakHeld);
  (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
});

test('the seeded streak never shows while the first read is in flight, and the real one shows once it lands', async () => {
  const tree = await renderGym();
  expect(strip(tree).length).toBeGreaterThan(0);
  // Was 1: the dev seed's 13 stood as the user's streak until the read ended.
  expect(streakCount(tree, mockStreak.current)).toHaveLength(0);

  answerStreak();
  await settle();
  await settle();
  expect(streakCount(tree, STREAK.current_streak).length).toBeGreaterThan(0);
});

test('a pull to refresh after a read has landed keeps the streak on screen', async () => {
  const tree = await renderGym();
  answerStreak();
  await settle();
  await settle();
  expect(streakCount(tree, STREAK.current_streak).length).toBeGreaterThan(0);

  fetchMock.mockImplementation((url: string) => (url.includes('/api/gym/streak') ? new Promise(() => undefined) : online(url)));
  const [scroll] = findAll(tree, (p) => typeof p.onRefresh === 'function');
  act(() => (scroll.props.onRefresh as () => void)());
  expect(streakCount(tree, STREAK.current_streak).length).toBeGreaterThan(0);
});
