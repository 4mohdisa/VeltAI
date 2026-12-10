// PHASE3_ROWS.md row 14, Gym streak detail (src/app/gym/streak.tsx) states.
// Mounts the real screen with fetch stubbed, so the real useGym hydration runs.
// The store starts with no streak and no sessions (a dev build seeds mock data
// on reset). A failed read shows the LoadFailedNotice and its Retry re-runs the
// read; a successful read with no streak shows the empty state; the copy is
// read from en.json.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import StreakDetailScreen from '@/app/gym/streak';
import { useGymStore } from '@/lib/data/gymStore';
import { color } from '@/lib/design/tokens';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/components/domain/StreakCounter', () => ({ StreakCounter: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const json = (data: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => ({ data, error: null }) });
// A 4xx is not retried (src/lib/api.ts retries only network errors and 5xx), so the failure lands at once.
const failed = () => Promise.resolve({ ok: false, status: 400, json: async () => ({ data: null, error: 'Bad request' }) });

const NO_STREAK = { current_streak: 0, longest_streak: 0, last_gym_date: null, freeze_used: false, last_freeze_date: null, total_days: 0 };

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

let fetchMock: jest.Mock;

/** Mounts the screen with /api/gym/streak answering `streakResponse`; sessions read as []. */
async function renderStreak(streakResponse: () => Promise<unknown>) {
  fetchMock = jest.fn((url: string) => (url.includes('/api/gym/streak') ? streakResponse() : json([])));
  (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <StreakDetailScreen />
    </SafeAreaProvider>,
  );
  await settle();
  return tree;
}

type Tree = Awaited<ReturnType<typeof renderStreak>>;
const hasText = (tree: Tree, text: string) => findAll(tree, (p) => p.children === text).length > 0;
const streakCalls = () => fetchMock.mock.calls.filter(([url]) => String(url).includes('/api/gym/streak')).length;

beforeEach(() => {
  useGymStore.getState().reset();
  useGymStore.setState({
    sessions: [],
    streak: { current: 0, longest: 0, totalGymDays: 0, freezesAvailable: 0, gymLoggedToday: false },
  });
});

test('a successful read with no streak shows the empty state and one log action', async () => {
  const tree = await renderStreak(() => json(NO_STREAK));

  expect(hasText(tree, en.gymStreak.emptyTitle)).toBe(true);
  expect(hasText(tree, en.gymStreak.emptyMessage)).toBe(true);
  expect(findAll(tree, (p) => p.title === en.addMenu.logGymSession).length).toBeGreaterThan(0);
  expect(hasText(tree, en.profile.streak)).toBe(true);
  expect(hasText(tree, en.gym.loadFailed)).toBe(false);
});

// Soak round 11: the empty state draws Lume's own flame (row 40), grey because
// there is no streak, at the empty state's icon size, not the SF Symbol.
test('the no-streak empty state draws the FlameGlyph, not the SF Symbol flame', async () => {
  const tree = await renderStreak(() => json(NO_STREAK));

  const flames = findAll(tree, (p) => p.testID === 'streak-flame' && p.viewBox !== undefined);
  expect(flames).toHaveLength(1);
  expect([flames[0].props.width, flames[0].props.height]).toEqual([40, 40]);
  // react-native-svg's host nodes repeat each stop with the colour as a number.
  const stops = flames[0].findAll((n) => typeof n.props.stopColor === 'string').map((n) => n.props.stopColor);
  expect(new Set(stops)).toEqual(new Set([color.gray400]));
  expect(findAll(tree, (p) => p.name === 'flame' || p.name === 'flame.fill')).toHaveLength(0);
});

test('a failed read with no streak shows the load failure and Retry runs the read again', async () => {
  const tree = await renderStreak(failed);

  expect(hasText(tree, en.gym.loadFailed)).toBe(true);
  expect(hasText(tree, en.gymStreak.emptyTitle)).toBe(false);
  const before = streakCalls();
  expect(before).toBeGreaterThan(0);

  const retry = findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function')[0];
  expect(retry).toBeDefined();
  await act(async () => {
    (retry.props.onPress as () => void)();
  });
  await settle();
  expect(streakCalls()).toBeGreaterThan(before);
});

test('a real streak shows the stat labels from en.json', async () => {
  const tree = await renderStreak(() =>
    json({ current_streak: 3, longest_streak: 6, last_gym_date: '2026-11-20', freeze_used: false, last_freeze_date: null, total_days: 14 }),
  );

  expect(hasText(tree, en.profile.longest)).toBe(true);
  expect(hasText(tree, en.gymStreak.sessions)).toBe(true);
  expect(hasText(tree, en.profile.freezes)).toBe(true);
  expect(hasText(tree, en.gymStreak.emptyTitle)).toBe(false);
});

test('a failed read over a stored streak keeps its numbers and shows the load failure above them', async () => {
  useGymStore.setState({ streak: { current: 3, longest: 6, totalGymDays: 14, freezesAvailable: 1, gymLoggedToday: false } });
  const tree = await renderStreak(failed);

  expect(hasText(tree, en.gym.loadFailed)).toBe(true);
  expect(findAll(tree, (p) => p.label === en.profile.longest && p.value === 6).length).toBe(1);
  expect(findAll(tree, (p) => p.value === '—' || p.value === 0).length).toBe(0);
});

describe('Try again over a stored streak', () => {
  const STORED = { current: 3, longest: 6, totalGymDays: 14, freezesAvailable: 1, gymLoggedToday: false };
  const longestShown = (tree: Tree, value: number) => findAll(tree, (p) => p.label === en.profile.longest && p.value === value).length === 1;
  const pressTryAgain = async (tree: Tree) => {
    const [retry] = findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function');
    await act(async () => (retry.props.onPress as () => void)());
    await settle();
  };

  test('a failed retry reads once more and keeps the numbers under the notice', async () => {
    useGymStore.setState({ streak: STORED });
    const tree = await renderStreak(failed);
    const before = streakCalls();

    await pressTryAgain(tree);

    expect(streakCalls() - before).toBe(1);
    expect(hasText(tree, en.gym.loadFailed)).toBe(true);
    expect(longestShown(tree, 6)).toBe(true);
  });

  test('a retry that succeeds clears the notice and shows the new numbers', async () => {
    useGymStore.setState({ streak: STORED });
    let answer: () => Promise<unknown> = failed;
    const tree = await renderStreak(() => answer());
    answer = () =>
      json({ current_streak: 4, longest_streak: 8, last_gym_date: '2026-11-20', freeze_used: false, last_freeze_date: null, total_days: 15 });

    await pressTryAgain(tree);

    expect(hasText(tree, en.gym.loadFailed)).toBe(false);
    expect(longestShown(tree, 8)).toBe(true);
    expect(longestShown(tree, 6)).toBe(false);
  });
});

describe('Try again while the read runs again', () => {
  const STORED = { current: 3, longest: 6, totalGymDays: 14, freezesAvailable: 1, gymLoggedToday: false };
  const tryAgainIn = (tree: Tree) => findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function');
  const spinners = (tree: Tree) => findAll(tree, (p) => p.accessibilityLabel === en.dashboard.streakLoading);

  test.each([
    ['nothing stored', undefined],
    ['a stored streak', STORED],
  ])('%s: a spinner stands in for Try again, and a second press reads nothing more', async (_name, stored) => {
    if (stored) useGymStore.setState({ streak: stored });
    let answer: () => Promise<unknown> = failed;
    const tree = await renderStreak(() => answer());
    expect(tryAgainIn(tree).length).toBeGreaterThan(0);
    expect(spinners(tree)).toHaveLength(0);
    expect(hasText(tree, en.gym.loadFailed)).toBe(true);

    let land: (response: unknown) => void = () => undefined;
    answer = () => new Promise((resolve) => (land = resolve));
    const before = streakCalls();
    const press = tryAgainIn(tree)[0].props.onPress as () => void;
    act(() => press());
    await settle();

    expect(spinners(tree).length).toBeGreaterThan(0);
    expect(tryAgainIn(tree)).toHaveLength(0);
    expect(hasText(tree, en.dashboard.streakLoading)).toBe(true);
    expect(hasText(tree, en.gym.loadFailed)).toBe(false);
    act(() => press());
    await settle();
    expect(streakCalls() - before).toBe(1);

    await act(async () => land(await failed()));
    await settle();
    expect(spinners(tree)).toHaveLength(0);
    expect(tryAgainIn(tree).length).toBeGreaterThan(0);
    expect(hasText(tree, en.gym.loadFailed)).toBe(true);
  });
});
