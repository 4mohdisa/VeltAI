// Row 31, round 714: My schedule's load-failed notice keeps its place while Try again
// reads, with a spinner and no Try again, the same busy state as TodayCard. A first
// read still shows the skeleton. Runs the real useSchedule, mocking @/lib/api only.
import { MyScheduleCard } from '@/components/gym/MyScheduleCard';
import type { WeeklySchedule } from '@/lib/api';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, findAll, renderScreen } from './helpers';

const mockGetSchedule = jest.fn();
jest.mock('@/lib/api', () => ({
  api: { gym: { getSchedule: (...args: unknown[]) => mockGetSchedule(...args) } },
}));

// Skeleton needs reanimated's useReducedMotion, which this environment lacks; the
// stand-in still carries its props, so the skeleton lines can be found by size.
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));

type Tree = ReturnType<typeof renderScreen>;

/** Every day planned with the same workout, so today's row names it whatever the date. */
const PLANNED: WeeklySchedule = [0, 1, 2, 3, 4, 5, 6].map((dow) => ({
  day_of_week: dow,
  day_name: `Day ${dow}`,
  is_rest_day: false,
  template_id: 't1',
  template: { id: 't1', user_id: 'u', name: 'Push day', estimated_duration_minutes: null, created_at: '', updated_at: '', exercises: [] },
}));

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

const skeletonLines = (tree: Tree) => findAll(tree, (p) => p.width === '50%' && p.height === 18).length;
const notices = (tree: Tree) => findAll(tree, (p) => p.message === en.gym.loadFailed && typeof p.onRetry === 'function');
const tryAgainIn = (tree: Tree) =>
  notices(tree)[0].findAll((n) => n.props.accessibilityLabel === en.common.tryAgain && typeof n.props.onPress === 'function');
const spinnersIn = (tree: Tree) => notices(tree)[0].findAll((n) => n.props.accessibilityLabel === en.gym.loadFailed);

beforeEach(() => mockGetSchedule.mockReset());

test('a first read in flight shows the skeleton, not the notice', async () => {
  mockGetSchedule.mockReturnValue(new Promise(() => undefined));
  const tree = renderScreen(<MyScheduleCard />);
  await settle();

  expect(skeletonLines(tree)).toBe(1);
  expect(notices(tree)).toHaveLength(0);
});

test('a failed read shows the notice with Try again, keeps it busy while Try again reads, and shows the plan once the read lands', async () => {
  mockGetSchedule.mockRejectedValue(new Error('Bad request'));
  const tree = renderScreen(<MyScheduleCard />);
  await settle();

  expect(notices(tree)).toHaveLength(1);
  expect(tryAgainIn(tree).length).toBeGreaterThan(0);
  expect(spinnersIn(tree)).toHaveLength(0);

  let land: (schedule: unknown) => void = () => undefined;
  mockGetSchedule.mockReturnValue(new Promise((resolve) => (land = resolve)));
  act(() => {
    (tryAgainIn(tree)[0].props.onPress as () => void)();
  });
  await settle();

  expect(notices(tree)).toHaveLength(1);
  expect(spinnersIn(tree).length).toBeGreaterThan(0);
  expect(tryAgainIn(tree)).toHaveLength(0);
  expect(skeletonLines(tree)).toBe(0);

  await act(async () => land(PLANNED));
  await settle();

  expect(notices(tree)).toHaveLength(0);
  expect(allText(tree)).toContain(en.gym.mySchedule);
  expect(allText(tree)).toContain('Push day');
});
