// TodayCard malformed-response guard (Phase 2 known gap) — src/components/gym
// /TodayCard.tsx reads today.is_rest_day/already_checked_in/exercises from
// useToday() (@/lib/data/gymSchedule, which calls api.gym.getToday()). Before
// the guard, any truthy-but-malformed response (an empty array, a string)
// fell through to `today.is_rest_day || !today.template`, which is true for
// any object with no `template` field, silently rendering "Rest day" for
// garbage data. This EXECUTES the real component, mocking @/lib/api at the
// module boundary only, so useToday's own loading/fallback logic still runs.
import { TodayCard } from '@/components/gym/TodayCard';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, findAll, renderScreen } from './helpers';

const mockGetToday = jest.fn();
// LoggedCard's own reads (useGymRange's listSessions, useEnergyBalance's
// getBalance) are only exercised once a test actually reaches the logged
// state — the three guard tests below never did, so these were unused until
// the already-checked-in test added at the bottom of this file.
const mockListSessions = jest.fn();
const mockGetBalance = jest.fn();
jest.mock('@/lib/api', () => ({
  api: {
    gym: {
      getToday: (...args: unknown[]) => mockGetToday(...args),
      listSessions: (...args: unknown[]) => mockListSessions(...args),
    },
    energy: { getBalance: (...args: unknown[]) => mockGetBalance(...args) },
  },
}));

// Skeleton animates through reanimated's useReducedMotion, which this render
// environment does not provide (same gap noted in gymHistory.render.test.tsx)
// — it crashes on TodayCard's initial `loading: true` render, before either
// fixture ever resolves. None of the tests below are about the loading
// state, so a plain stand-in is enough.
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));

// The shared expo-router mock (render/setup.ts) has no useFocusEffect — same
// override as gymStreakStripFootnote.render.test.tsx: a stand-in that just
// runs the effect once on mount (test-renderer never "focuses").
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
  usePathname: () => '/(tabs)/gym',
  Href: {},
}));

const PLANNED_WORKOUT = {
  day_of_week: 2,
  day_name: 'Tuesday',
  is_rest_day: false,
  template: {
    id: 'tpl1',
    user_id: 'u1',
    name: 'Push day',
    estimated_duration_minutes: 45,
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z',
    exercises: [],
  },
  exercises: [
    {
      id: 'te1',
      template_id: 'tpl1',
      exercise_id: 'ex1',
      planned_sets: 3,
      planned_reps: 8,
      planned_weight: 60,
      planned_weight_unit: 'kg',
      planned_duration_minutes: null,
      rest_seconds: 90,
      sort_order: 0,
      created_at: '2026-11-01T00:00:00Z',
      exercise: {
        id: 'ex1',
        name: 'Bench press',
        muscle_group_primary: 'chest',
        muscle_groups_secondary: [],
        category: 'push',
        exercise_type: 'strength',
        equipment: 'barbell',
        difficulty: 'intermediate',
        description: '',
        met_value: 5,
      },
    },
  ],
  already_checked_in: false,
  session_id: null,
};

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

beforeEach(() => {
  mockGetToday.mockReset();
  mockListSessions.mockReset().mockResolvedValue([]);
  mockGetBalance.mockReset().mockResolvedValue(null);
});

test('renders the workout from a valid TodayWorkout response', async () => {
  mockGetToday.mockResolvedValue(PLANNED_WORKOUT);

  const tree = renderScreen(<TodayCard />);
  await settle();

  const text = allText(tree);
  expect(text).toContain('Push day');
  expect(text).toContain('Bench press');
  expect(text).toContain('Start workout');
});

test('a truthy non-object response does not render Rest day', async () => {
  mockGetToday.mockResolvedValue([]);

  const tree = renderScreen(<TodayCard />);
  await settle();

  const text = allText(tree);
  expect(text).not.toContain('Rest day');
  expect(text).toContain("Couldn't load your gym data.");
});

test('an object missing the required fields does not render Rest day', async () => {
  mockGetToday.mockResolvedValue({ day_of_week: 2, day_name: 'Tuesday' });

  const tree = renderScreen(<TodayCard />);
  await settle();

  const text = allText(tree);
  expect(text).not.toContain('Rest day');
  expect(text).toContain("Couldn't load your gym data.");
});

test('the first focus is the mount, which reads once, without blanking the card', async () => {
  mockGetToday.mockResolvedValue(PLANNED_WORKOUT);

  const tree = renderScreen(<TodayCard />);
  await settle();

  // The mocked useFocusEffect above ran its callback once on mount. That first focus
  // is the mount, so only useToday's own mount fetch reads; a return to the tab reads
  // again (todayCardMountOnce.render.test.tsx).
  expect(mockGetToday).toHaveBeenCalledTimes(1);

  // Skeleton is mocked to render null, so it leaves no trace of its own: the card
  // never fell back to the empty loading branch, and the workout content is here.
  const text = allText(tree);
  expect(text).toContain('Push day');
  expect(text).toContain('Bench press');
  expect(text).toContain('Start workout');
});

// The LoggedCard gotcha (PHASE2_ROWS.md row 9): useGymRange(1) fetches a
// one-day window at render time, keyed off the device clock — not off the
// logged session's own date — so a session logged just before a day
// boundary (or simply not yet in that window) can come back without a
// matching row. Before this test, `sessions.find` returning undefined fell
// through to a bare `null`: the Logged header stayed, but the stats/chips
// and any explanation both silently disappeared. There is no richer "create
// response" available here to fall back on first — api.gym.createSession's
// result is only ever used (mutations.ts) to swap an id onto the store's own
// simplified history shape, which has no exercises/duration fields
// LoggedSessionDetail could read — so the fix is the honest one: say the
// read came back incomplete, with the existing retry notice, instead of
// rendering nothing.
test('a checked-in session missing from the fetched range shows a retry notice, not nothing', async () => {
  mockGetToday.mockResolvedValue({ ...PLANNED_WORKOUT, already_checked_in: true, session_id: 'outside-range' });
  mockListSessions.mockResolvedValue([]); // the range read landed, just without this session

  const tree = renderScreen(<TodayCard />);
  await settle();

  const text = allText(tree);
  expect(text).toContain('Logged'); // the header still renders
  expect(text).toContain("Couldn't load your gym data.");
  expect(text).not.toContain('Bench press'); // no stats/chips to show — there's no data
});

// TodayCard now asks useGymRange for two days (today and yesterday) instead
// of one, so a session dated the day before — e.g. logged right at a
// midnight boundary — is still in the fetched window and resolves by id.
test('a logged session dated the day before is still found and shown', async () => {
  mockGetToday.mockResolvedValue({ ...PLANNED_WORKOUT, already_checked_in: true, session_id: 'g1' });
  mockListSessions.mockResolvedValue([
    {
      id: 'g1',
      user_id: 'u1',
      date: '2026-11-19', // yesterday, relative to this fixture's "today"
      name: 'Push day',
      notes: null,
      duration_minutes: 40,
      created_at: '2026-11-19T20:00:00Z',
      exercises: [
        { id: 'ge1', session_id: 'g1', name: 'Bench press', sets: 3, reps: 8, weight: 60, weight_unit: 'kg', rest_seconds: 90, notes: null },
      ],
    },
  ]);

  const tree = renderScreen(<TodayCard />);
  await settle();

  const text = allText(tree);
  expect(text).toContain('Bench press');
  expect(text).not.toContain("Couldn't load your gym data.");
});

test('a first read in flight shows the skeleton, not the failed text, for today and for the logged session', async () => {
  const skeletonLines = () => findAll(tree, (p) => p.width === '55%' && p.height === 18).length;
  let landToday: (today: unknown) => void = () => undefined;
  mockGetToday.mockReturnValue(new Promise((resolve) => (landToday = resolve)));
  mockListSessions.mockReturnValue(new Promise(() => undefined));
  const tree = renderScreen(<TodayCard />);
  await settle();
  expect(skeletonLines()).toBe(1);
  expect(allText(tree)).not.toContain(en.gym.loadFailed);

  await act(async () => landToday({ ...PLANNED_WORKOUT, already_checked_in: true, session_id: 'g1' }));
  await settle();
  expect(allText(tree)).toContain('Logged');
  expect(skeletonLines()).toBe(1);
  expect(allText(tree)).not.toContain(en.gym.loadFailed);
});

describe('while Try again reads', () => {
  type Tree = ReturnType<typeof renderScreen>;
  const notice = (tree: Tree) => findAll(tree, (p) => p.message === en.gym.loadFailed && typeof p.onRetry === 'function')[0];
  const tryAgainIn = (tree: Tree) =>
    notice(tree).findAll((n) => n.props.accessibilityLabel === en.common.tryAgain && typeof n.props.onPress === 'function');
  const spinnersIn = (tree: Tree) => notice(tree).findAll((n) => n.props.accessibilityLabel === en.gym.loadFailed);

  /** Presses Try again over a read left open, then lands `secondAnswer`, checking the notice before, during and after. */
  const expectBusyWhileReading = async (tree: Tree, read: jest.Mock, secondAnswer: () => Promise<unknown>) => {
    expect(tryAgainIn(tree).length).toBeGreaterThan(0);
    expect(spinnersIn(tree)).toHaveLength(0);

    let land: (answer: Promise<unknown>) => void = () => undefined;
    read.mockReturnValue(new Promise((resolve) => (land = resolve)));
    act(() => (tryAgainIn(tree)[0].props.onPress as () => void)());
    await settle();
    expect(spinnersIn(tree).length).toBeGreaterThan(0);
    expect(tryAgainIn(tree)).toHaveLength(0);
    expect(allText(tree)).toContain(en.gym.loadFailed);

    await act(async () => land(secondAnswer()));
    await settle();
    expect(spinnersIn(tree)).toHaveLength(0);
    expect(tryAgainIn(tree).length).toBeGreaterThan(0);
  };

  test('a failed read of today keeps its notice, with a spinner and no Try again, until it fails again', async () => {
    mockGetToday.mockRejectedValue(new Error('Bad request'));
    const tree = renderScreen(<TodayCard />);
    await settle();

    await expectBusyWhileReading(tree, mockGetToday, () => Promise.reject(new Error('Bad request')));
  });

  test('a logged session missing from the range keeps its notice the same way', async () => {
    mockGetToday.mockResolvedValue({ ...PLANNED_WORKOUT, already_checked_in: true, session_id: 'outside-range' });
    const tree = renderScreen(<TodayCard />);
    await settle();

    await expectBusyWhileReading(tree, mockListSessions, () => Promise.resolve([]));
  });
});
