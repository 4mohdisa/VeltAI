// Row 31: Profile (src/app/profile/index.tsx). After a gym read settles the streak cards show
// what the device holds, labelled when the read failed. Try again reads the gym again over them.
// The read in flight used to swap the cards for skeletons. The real useGym runs over a mocked api.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import type { ReactTestRenderer } from 'react-test-renderer';

import ProfileScreen from '@/app/profile/index';
import { useGymStore } from '@/lib/data/gymStore';
import { setQueueAccount } from '@/lib/offline/queue';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => jest.requireActual('react').createElement('Skeleton', { testID: 'skeleton' }),
}));
jest.mock('@/components/domain/StreakCounter', () => ({ StreakCounter: () => null }));
jest.mock('@/lib/auth/appState', () => ({ useAppState: () => ({ dispatch: jest.fn() }) }));
jest.mock('@/lib/billing/purchases', () => ({
  hasProEntitlement: () => false,
  isBillingEnabled: () => false,
  restorePurchases: jest.fn(),
}));
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useUserProfile: () => ({ name: 'Sam', email: 'sam@example.test' }),
}));

const mockStreak = jest.fn();
jest.mock('@/lib/api', () => ({
  api: {
    gym: {
      listSessions: async () => [],
      streak: (...args: unknown[]) => mockStreak(...args),
    },
  },
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const badRequest = () => Promise.reject(Object.assign(new Error('Bad request'), { status: 400 }));
const inFlight = () => new Promise(() => undefined);

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

async function renderProfile() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ProfileScreen />
    </SafeAreaProvider>,
  );
  await settle();
  return tree;
}

const stats = (tree: ReactTestRenderer) => findAll(tree, (p) => p.label === en.profile.longest);
const skeletons = (tree: ReactTestRenderer) => findAll(tree, (p) => p.testID === 'skeleton');

beforeEach(() => {
  useGymStore.getState().reset();
  mockStreak.mockReset();
});

test('Try again after a 400 keeps the gym stats already on screen', async () => {
  mockStreak.mockImplementation(badRequest);
  const tree = await renderProfile();
  expect(stats(tree).length).toBeGreaterThan(0);

  mockStreak.mockImplementation(inFlight);
  const [notice] = findAll(tree, (p) => p.message === en.profile.loadFailed);
  const [retry] = notice.findAll((n) => n.props.accessibilityLabel === en.common.tryAgain && typeof n.props.onPress === 'function');
  act(() => (retry.props.onPress as () => void)());
  // Was 0: the skeletons stood in for the stats until the read ended.
  expect(stats(tree).length).toBeGreaterThan(0);
  expect(skeletons(tree)).toHaveLength(0);
});

test('a first gym read that has not landed shows the skeletons, not the stats', async () => {
  mockStreak.mockImplementation(inFlight);
  const tree = await renderProfile();
  expect(skeletons(tree).length).toBeGreaterThan(0);
  expect(stats(tree)).toHaveLength(0);
});

test('one tap on Try again reads once; while it reads, the notice and its button are gone, and come back if it fails', async () => {
  mockStreak.mockImplementation(badRequest);
  const tree = await renderProfile();
  const notices = () => findAll(tree, (p) => p.message === en.profile.loadFailed);
  const tryAgain = () => findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function');

  const pending: (() => void)[] = [];
  const fail = () => pending.splice(0).forEach((reject) => reject());
  mockStreak.mockImplementation(() => new Promise((_, reject) => pending.push(() => reject(Object.assign(new Error('Bad request'), { status: 400 })))));
  const readsBefore = mockStreak.mock.calls.length;
  act(() => (tryAgain()[0].props.onPress as () => void)());
  // Was 1: the notice stayed up with Try again live, and nothing said a read was running.
  expect(notices()).toHaveLength(0);
  expect(tryAgain()).toHaveLength(0);
  expect(stats(tree).length).toBeGreaterThan(0);

  // The streak call starts after the queue loads, so let it start before failing it.
  await settle();
  expect(mockStreak.mock.calls.length).toBe(readsBefore + 1);
  expect(notices()).toHaveLength(0);
  await act(async () => fail());
  await settle();
  expect(notices()).toHaveLength(1);
  expect(tryAgain().length).toBeGreaterThan(0);
  expect(mockStreak.mock.calls.length).toBe(readsBefore + 1);
});

const tryAgainIn = (tree: ReactTestRenderer) =>
  findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function');
const spinners = (tree: ReactTestRenderer) => findAll(tree, (p) => p.accessibilityLabel === en.dashboard.streakLoading);
const STREAK = { current_streak: 4, longest_streak: 9, total_days: 21, freeze_used: false, last_gym_date: null, last_freeze_date: null };

test('two taps on Try again in the same frame read the streak once', async () => {
  mockStreak.mockImplementation(badRequest);
  const tree = await renderProfile();
  const readsBefore = mockStreak.mock.calls.length;

  const tap = tryAgainIn(tree)[0].props.onPress as () => void;
  act(() => {
    tap();
    tap();
  });
  await settle();
  // Was 2 more: the shared read hook started a second read over the one running.
  expect(mockStreak.mock.calls.length).toBe(readsBefore + 1);
});

test('while Try again reads, a spinner says the streak is loading, and it goes when the read lands', async () => {
  mockStreak.mockImplementation(badRequest);
  const tree = await renderProfile();
  expect(spinners(tree)).toHaveLength(0);

  let land: (streak: typeof STREAK) => void = () => undefined;
  mockStreak.mockImplementation(() => new Promise((resolve) => (land = resolve)));
  act(() => (tryAgainIn(tree)[0].props.onPress as () => void)());
  expect(spinners(tree).length).toBeGreaterThan(0);
  expect(tryAgainIn(tree)).toHaveLength(0);

  await settle();
  expect(spinners(tree).length).toBeGreaterThan(0);
  await act(async () => land(STREAK));
  await settle();
  expect(spinners(tree)).toHaveLength(0);
  expect(String(stats(tree)[0].props.value)).toBe('9');
});

test('a failed first gym read shows a dash for the streak stats, not 0', async () => {
  mockStreak.mockImplementation(badRequest);
  const tree = await renderProfile();
  const values = stats(tree).map((n) => String(n.props.value));
  expect(values.join(',')).toBe('—');
  expect(values.includes('0')).toBe(false);
});

test('after a good read, another account whose first read fails sees dashes, not 0 or the last numbers', async () => {
  await setQueueAccount('user-a');
  mockStreak.mockResolvedValue({ current_streak: 4, longest_streak: 9, total_days: 21, freeze_used: false, last_gym_date: null, last_freeze_date: null });
  const tree = await renderProfile();
  const longest = () => String(stats(tree)[0].props.value);
  expect(longest()).toBe('9');

  mockStreak.mockImplementation(badRequest);
  await act(async () => {
    useGymStore.getState().reset();
    await setQueueAccount('user-b');
  });
  await settle();
  expect(findAll(tree, (p) => p.message === en.profile.loadFailed).length).toBe(1);
  expect(longest()).toBe('—');
});
