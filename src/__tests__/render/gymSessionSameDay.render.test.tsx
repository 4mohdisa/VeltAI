// Row 31: what counts as "already logged today" on the Gym session screen
// (src/app/gym/session.tsx): the server's answer or this device's own log, which
// also covers a workout still in the offline queue. Mounts the real screen over
// the real store and queue, with fetch stubbed and the clock fixed. The sheet's
// own buttons are covered by gymSessionSameDayConfirm.render.test.tsx.
import { router } from 'expo-router';
import { Alert } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GymSessionScreen from '@/app/gym/session';
import type { PlannedValues } from '@/components/gym/PlannedValuesForm';
import * as analytics from '@/lib/analytics';
import type { ExerciseLibraryItem } from '@/lib/api';
import { logGymSession } from '@/lib/data';
import { useGymStore } from '@/lib/data/gymStore';
import { hydrateGym } from '@/lib/data/hooks';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests, pendingCount } from '@/lib/offline/queue';
import { act, buttonWithTitle, findAll, renderScreen, tapHost } from './helpers';

const mockParams: { mode?: string } = {};
const mockAddListener = jest.fn((_event: string, _cb: (e: unknown) => void) => jest.fn());
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn() },
  useLocalSearchParams: () => mockParams,
  useNavigation: () => ({ addListener: mockAddListener, dispatch: jest.fn() }),
  usePathname: () => '/gym/session',
  useFocusEffect: () => undefined,
}));
jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonList: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const YESTERDAY = new Date(2026, 10, 29, 18, 0);
const NOW = new Date(2026, 10, 30, 9, 0);

const json = (data: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => ({ data, error: null }) });
// A 4xx is not retried (src/lib/api.ts retries only network errors and 5xx), so the failure lands at once.
const failed = () => Promise.resolve({ ok: false, status: 400, json: async () => ({ data: null, error: 'Bad request' }) });
const todayIs = (alreadyCheckedIn: boolean) => () =>
  json({
    is_rest_day: false,
    template: { id: 't1', name: 'Push', estimated_duration_minutes: 45 },
    exercises: [
      {
        id: 'te1',
        exercise: { id: 'ex1', name: 'Bench Press', exercise_type: 'strength' },
        planned_sets: 3,
        planned_reps: 8,
        planned_weight: 60,
        planned_weight_unit: 'kg',
      },
    ],
    already_checked_in: alreadyCheckedIn,
    session_id: null,
  });

const STREAK = { current_streak: 3, longest_streak: 9, last_gym_date: '2026-11-29', freeze_used: false, last_freeze_date: null, total_days: 12 };

/** What the server answers; a test swaps any of them while the screen is open. */
const server: Record<'today' | 'streak' | 'create', () => Promise<unknown>> = {
  streak: () => json(STREAK),
  today: todayIs(false),
  create: () => json({ id: 'sess-1' }),
};
let fetchMock: jest.Mock;
const calls = (path: string, method: string) =>
  fetchMock.mock.calls.filter(([url, init]) => url.endsWith(path) && (init?.method ?? 'GET') === method).length;
const statusReads = () => calls('/api/gym/streak', 'GET');
const creates = () => calls('/api/gym/sessions', 'POST');

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

async function renderSession() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GymSessionScreen />
    </SafeAreaProvider>,
  );
  await settle();
  return tree;
}
type Tree = Awaited<ReturnType<typeof renderSession>>;

const NOT_DONE = en.gymSession.rowNotDone.replace('{{name}}', 'Bench Press');
/** Ticks the planned exercise if it is not yet, then presses Finish. */
const finish = async (tree: Tree) => {
  if (findAll(tree, (p) => p.accessibilityLabel === NOT_DONE).length > 0) tapHost(tree, NOT_DONE);
  tapHost(tree, en.gymSession.finish);
  await settle();
};
const hasText = (tree: Tree, text: string) => findAll(tree, (p) => p.children === text).length > 0;
const sheetShown = (tree: Tree) => hasText(tree, en.gymSession.alreadyLoggedBody);
const canFinish = (tree: Tree) => buttonWithTitle(tree, en.gymSession.finish) !== undefined;
/** Presses Finish twice in one act, before the screen renders again. */
const finishTwiceInOneTap = async (tree: Tree) => {
  const [host] = findAll(tree, (p) => p.accessibilityLabel === en.gymSession.finish && typeof p.onClick === 'function');
  act(() => {
    (host.props.onClick as (e: object) => void)({});
    (host.props.onClick as (e: object) => void)({});
  });
  await settle();
};

const EXTRA: ExerciseLibraryItem = {
  id: 'ex2',
  name: 'Lateral Raise',
  muscle_group_primary: 'shoulders',
  muscle_groups_secondary: [],
  category: 'isolation',
  exercise_type: 'strength',
  equipment: 'dumbbell',
  difficulty: 'beginner',
  description: '',
  met_value: 3,
};
const PLANNED: PlannedValues = { sets: 3, reps: 12, weight: 10, weight_unit: 'kg' };
/** Adds EXTRA through the exercise picker's own onPick callback. */
const pickExtra = (tree: Tree) => {
  const [picker] = findAll(tree, (p) => typeof p.onPick === 'function');
  act(() => (picker.props.onPick as (ex: ExerciseLibraryItem, values: PlannedValues) => void)(EXTRA, PLANNED));
};

const logOnThisDevice = async () => {
  logGymSession({ durationMin: 30 }, { name: 'Push', exercises: [], completionRate: 1 });
  await settle();
};

beforeEach(async () => {
  jest.useFakeTimers({ now: NOW, doNotFake: ['setImmediate'] });
  await __resetForTests();
  useGymStore.getState().reset();
  delete mockParams.mode;
  jest.mocked(router.canGoBack).mockReturnValue(true);
  Object.assign(server, { today: todayIs(false), streak: () => json(STREAK), create: () => json({ id: 'sess-1' }) });
  fetchMock = jest.fn((url: string, init?: RequestInit) => {
    if (url.includes('/api/gym/today')) return server.today();
    if (url.includes('/api/gym/streak')) return server.streak();
    return init?.method === 'POST' ? server.create() : json([]);
  });
  (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
});
afterEach(() => jest.useRealTimers());

test('logged according to the server: Finish asks first', async () => {
  server.today = todayIs(true);
  const tree = await renderSession();
  await finish(tree);
  expect(sheetShown(tree)).toBe(true);
  expect(creates()).toBe(0);
});

test('logged on this device, server not caught up: Finish asks first', async () => {
  await logOnThisDevice();
  fetchMock.mockClear();
  const tree = await renderSession();
  await finish(tree);
  expect(sheetShown(tree)).toBe(true);
  expect(creates()).toBe(0);
});

test('first workout still in the offline queue: Finish asks first, and Save anyway queues the second', async () => {
  server.create = () => Promise.reject(new TypeError('Network request failed'));
  await logOnThisDevice();
  expect(pendingCount()).toBe(1);

  const tree = await renderSession();
  await finish(tree);
  expect(sheetShown(tree)).toBe(true);
  expect(pendingCount()).toBe(1);

  tapHost(tree, en.gymSession.saveAnyway);
  await settle();
  expect(pendingCount()).toBe(2);
});

test('a refresh while the first workout is still queued: Finish still asks first', async () => {
  server.create = () => Promise.reject(new TypeError('Network request failed'));
  await logOnThisDevice();
  await act(hydrateGym);

  const tree = await renderSession();
  await finish(tree);
  expect(sheetShown(tree)).toBe(true);
  expect(pendingCount()).toBe(1);
});

test('a flag from the previous day does not ask: Finish saves at once', async () => {
  jest.setSystemTime(YESTERDAY);
  await logOnThisDevice();
  jest.setSystemTime(NOW);
  fetchMock.mockClear();

  const tree = await renderSession();
  await finish(tree);
  expect(sheetShown(tree)).toBe(false);
  expect(creates()).toBe(1);
});

test('direct open, the screen stays after saving: today is read again and a second Finish asks first', async () => {
  jest.mocked(router.canGoBack).mockReturnValue(false);
  const tree = await renderSession();
  await finish(tree);
  expect(creates()).toBe(1);
  expect(calls('/api/gym/today', 'GET')).toBe(2);

  await finish(tree);
  expect(sheetShown(tree)).toBe(true);
  expect(creates()).toBe(1);
});

test('direct open, the read after saving fails: the load failure shows and Finish is gone', async () => {
  jest.mocked(router.canGoBack).mockReturnValue(false);
  const tree = await renderSession();
  pickExtra(tree);
  server.today = failed;
  await finish(tree);
  expect(hasText(tree, en.gym.loadFailed)).toBe(true);
  expect(canFinish(tree)).toBe(false);

  server.today = todayIs(true);
  tapHost(tree, en.common.tryAgain);
  await settle();
  expect(hasText(tree, en.gym.loadFailed)).toBe(false);
  expect(canFinish(tree)).toBe(true);
});

test('direct open, the first read fails: no save is offered, even with an exercise added', async () => {
  server.today = failed;
  const tree = await renderSession();
  pickExtra(tree);
  expect(hasText(tree, en.gym.loadFailed)).toBe(true);
  expect(canFinish(tree)).toBe(false);
});

test('opened from the log sheet, which has read today: an added exercise can still be saved', async () => {
  mockParams.mode = 'picker';
  server.today = failed;
  const tree = await renderSession();
  pickExtra(tree);
  expect(hasText(tree, en.gym.loadFailed)).toBe(false);
  expect(canFinish(tree)).toBe(true);
});

test('loaded: two taps in the same frame save one session', async () => {
  mockParams.mode = 'picker';
  const tree = await renderSession();
  pickExtra(tree);
  await finishTwiceInOneTap(tree);
  expect(statusReads()).toBe(0);
  expect(creates()).toBe(1);
  expect(sheetShown(tree)).toBe(false);
});

test('opened at the root: two taps in the same frame save one session and do not ask again', async () => {
  jest.mocked(router.canGoBack).mockReturnValue(false);
  mockParams.mode = 'picker';
  const tree = await renderSession();
  pickExtra(tree);
  await finishTwiceInOneTap(tree);
  expect(creates()).toBe(1);
  expect(sheetShown(tree)).toBe(false);
});

test('workout_logged is tracked once per save, with no properties, and not while the sheet is asking', async () => {
  const trackSpy = jest.spyOn(analytics, 'track');
  const logged = () => trackSpy.mock.calls.filter(([name]) => name === 'workout_logged');
  jest.mocked(router.canGoBack).mockReturnValue(false);
  const tree = await renderSession();
  await finish(tree);
  expect(logged()).toEqual([['workout_logged']]);

  await finish(tree);
  expect(sheetShown(tree)).toBe(true);
  expect(logged()).toHaveLength(1);

  tapHost(tree, en.gymSession.saveAnyway);
  await settle();
  expect(logged()).toEqual([['workout_logged'], ['workout_logged']]);
  trackSpy.mockRestore();
});

describe('direct open: the gym status is read again before a save', () => {
  const loggedElsewhere = () => json({ ...STREAK, last_gym_date: '2026-11-30' });

  test('logged elsewhere since the screen opened: the already logged sheet shows and nothing is saved', async () => {
    const tree = await renderSession();
    server.streak = loggedElsewhere;
    await finish(tree);
    expect(statusReads()).toBe(1);
    expect(sheetShown(tree)).toBe(true);
    expect(creates()).toBe(0);
  });

  test('not logged: one read and one save, even when Finish is pressed twice', async () => {
    const tree = await renderSession();
    tapHost(tree, NOT_DONE);
    tapHost(tree, en.gymSession.finish);
    tapHost(tree, en.gymSession.finish);
    await settle();
    expect(statusReads()).toBe(1);
    expect(sheetShown(tree)).toBe(false);
    expect(creates()).toBe(1);
  });

  test('not logged: Finish pressed twice before the screen renders again reads and saves once', async () => {
    const tree = await renderSession();
    tapHost(tree, NOT_DONE);
    await finishTwiceInOneTap(tree);
    expect(statusReads()).toBe(1);
    expect(creates()).toBe(1);
  });

  test('the read fails: the load failure shows, nothing is saved and the ticks stay; Try again saves once', async () => {
    server.streak = failed;
    const tree = await renderSession();
    await finish(tree);
    expect(hasText(tree, en.gym.loadFailed)).toBe(true);
    expect(creates()).toBe(0);
    expect(findAll(tree, (p) => p.accessibilityLabel === NOT_DONE)).toHaveLength(0);

    server.streak = () => json(STREAK);
    tapHost(tree, en.common.tryAgain);
    await settle();
    expect(hasText(tree, en.gym.loadFailed)).toBe(false);
    expect(creates()).toBe(1);
  });

  test('the ticks cannot change while the read runs, and discarding then saves nothing', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    let answer: () => void = () => undefined;
    server.streak = () => new Promise((resolve) => (answer = () => resolve(json(STREAK))));
    const tree = await renderSession();
    await finish(tree);
    expect(findAll(tree, (p) => p.pointerEvents === 'none').length).toBeGreaterThan(0);

    const beforeRemove = mockAddListener.mock.calls.filter(([event]) => event === 'beforeRemove').at(-1)?.[1];
    act(() => beforeRemove?.({ preventDefault: jest.fn(), data: { action: {} } }));
    act(() => alertSpy.mock.calls[0][2]?.find((b) => b.text === en.gymSession.discard)?.onPress?.());
    answer();
    await settle();
    expect(creates()).toBe(0);
    alertSpy.mockRestore();
  });

  test('opened from the log sheet, which has read it: Finish does not read it again', async () => {
    mockParams.mode = 'ticklist';
    const tree = await renderSession();
    await finish(tree);
    expect(statusReads()).toBe(0);
    expect(creates()).toBe(1);
  });
});
