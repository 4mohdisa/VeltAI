// Row 14b Fix 7: the Gym tab's log button shows on every day that has no
// session yet, not only on a day with a scheduled workout. The tab always shows
// today; the calendar only pages months, so a past month is the one other view.
// Row 31: it is disabled while the streak read is loading or has failed, because
// only a read can say today is not logged already.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GymLogScreen from '@/app/(tabs)/gym';
import { useGymStore } from '@/lib/data/gymStore';
import en from '@/lib/i18n/locales/en.json';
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
  Href: {},
}));

// Without metrics the provider renders nothing until it measures, which never happens here.
const METRICS: Metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

const json = (data: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => ({ data, error: null }) });

// The last session was the day before the pinned clock, so today has none.
const STREAK = {
  current_streak: 3,
  longest_streak: 5,
  total_days: 5,
  last_gym_date: '2026-11-19',
  freeze_used: false,
  last_freeze_date: null,
};

const REST_DAY = {
  day_of_week: 5,
  day_name: 'Friday',
  is_rest_day: true,
  template: null,
  exercises: [],
  already_checked_in: false,
  session_id: null,
};

const EMPTY_PLAN = {
  ...REST_DAY,
  is_rest_day: false,
  template: {
    id: 'tmpl1',
    user_id: 'u1',
    name: 'Push day',
    estimated_duration_minutes: 45,
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z',
    exercises: [],
  },
};

jest.useFakeTimers({ doNotFake: ['setImmediate'] }).setSystemTime(new Date(2026, 10, 20, 9, 0, 0));

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

type StreakRead = 'loaded' | 'loading' | 'failed';
let streakRead: StreakRead = 'loaded';

beforeEach(() => {
  streakRead = 'loaded';
});

const readStreak = () => {
  if (streakRead === 'loading') return new Promise(() => {});
  if (streakRead === 'failed') return Promise.resolve({ ok: false, status: 400, json: async () => ({ data: null, error: 'bad' }) });
  return json(STREAK);
};

async function renderGym(today: unknown) {
  useGymStore.getState().reset();
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string) => {
    if (url.includes('/api/gym/streak')) return readStreak();
    if (url.includes('/api/gym/patterns')) return json(null);
    if (url.includes('/api/gym/today')) return json(today);
    return json([]);
  });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GymLogScreen />
    </SafeAreaProvider>,
  );
  await settle();
  await settle();
  return tree;
}

const logButton = (tree: Awaited<ReturnType<typeof renderGym>>) =>
  findAll(tree, (p) => p.accessibilityLabel === en.gym.logThisSession && typeof p.onPress === 'function')[0];

test.each([
  ['a rest day with no session', REST_DAY],
  ['a planned day with no exercises', EMPTY_PLAN],
])('%s shows the log button, which opens log session', async (_label, today) => {
  const tree = await renderGym(today);
  const button = logButton(tree);
  expect(button).toBeDefined();
  act(() => (button.props.onPress as () => void)());
  expect(router.push).toHaveBeenCalledWith('/gym/log-session');
});

test('the log button stays while a past month is on the calendar', async () => {
  const tree = await renderGym(REST_DAY);
  const prev = findAll(tree, (p) => p.accessibilityLabel === en.calendar.previousMonth && typeof p.onPress === 'function')[0];
  act(() => (prev.props.onPress as () => void)());
  await settle();
  expect(logButton(tree)).toBeDefined();
});

// The host node's own press handler, which respects disabled as a real tap does.
function tapLog(tree: Awaited<ReturnType<typeof renderGym>>) {
  const [host] = findAll(tree, (p) => p.accessibilityLabel === en.gym.logThisSession && typeof p.onClick === 'function');
  act(() => (host.props.onClick as (e: object) => void)({}));
  return host;
}

test('once the streak read lands, a tap on the log button opens log session', async () => {
  const host = tapLog(await renderGym(REST_DAY));
  expect(host.props.accessibilityState).toMatchObject({ disabled: false });
  expect(router.push).toHaveBeenCalledWith('/gym/log-session');
});

test('while the streak read is loading, a tap on the log button does nothing', async () => {
  streakRead = 'loading';
  const host = tapLog(await renderGym(REST_DAY));
  expect(host.props.accessibilityState).toMatchObject({ disabled: true });
  expect(router.push).not.toHaveBeenCalled();
});

test('after a failed streak read, a tap does not start a log until Try again reads the streak', async () => {
  streakRead = 'failed';
  const tree = await renderGym(REST_DAY);
  const host = tapLog(tree);
  expect(host.props.accessibilityState).toMatchObject({ disabled: true });
  expect(router.push).not.toHaveBeenCalled();

  streakRead = 'loaded';
  const [notice] = findAll(tree, (p) => p.message === en.gym.loadFailed && typeof p.onRetry === 'function');
  const retry = notice.find((n) => n.props.accessibilityLabel === en.common.tryAgain && typeof n.props.onPress === 'function');
  act(() => (retry.props.onPress as () => void)());
  await settle();
  await settle();
  expect(findAll(tree, (p) => p.message === en.gym.loadFailed)).toHaveLength(0);
  tapLog(tree);
  expect(router.push).toHaveBeenCalledWith('/gym/log-session');
});
