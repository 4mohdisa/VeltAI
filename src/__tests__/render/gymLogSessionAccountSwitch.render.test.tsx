// PHASE4_ROWS.md row 31, hunt round 1041: what the Log session sheet (src/app/gym/log-session.tsx)
// holds for one account starts afresh when another signs in directly: the "Only some" sheet
// closes, its unticked exercises tick again, the celebration goes, and a save made by the last
// account no longer stands in for "already logged today". Same mocks as
// gymLogSessionSomeOfIt.render.test.tsx; the real queue tells of the account.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import LogSessionScreen from '@/app/gym/log-session';
import { useToastStore } from '@/components/display/toastStore';
import { useToday } from '@/lib/data/gymSchedule';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, findAll, renderScreen } from './helpers';

let mockLoggedToday = false;
jest.mock('@/lib/data/gymSchedule', () => ({ useToday: jest.fn() }));
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  logGymSession: jest.fn(),
  useGym: () => ({
    data: { streak: { gymLoggedToday: mockLoggedToday }, loggedDays: [], frozenDates: [], sessions: [] },
    isLoading: false,
    error: null,
    refetch: jest.fn(),
  }),
}));
jest.mock('@/lib/data/gymStore', () => ({
  ...jest.requireActual('@/lib/data/gymStore'),
  currentStreak: (s: { gymLoggedToday: boolean }) => ({ ...s, current: 3 }),
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));
// Its animation reads reanimated's useReducedMotion, which this environment lacks; only its props are checked.
jest.mock('@/components/gym/CelebrationCard', () => ({ CelebrationCard: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const planned = (id: string, name: string) => ({
  id,
  template_id: 'tmpl1',
  exercise_id: `ex-${id}`,
  planned_sets: 3,
  planned_reps: 10,
  planned_weight: null,
  planned_weight_unit: null,
  planned_duration_minutes: null,
  rest_seconds: null,
  sort_order: 0,
  created_at: '2026-11-01T00:00:00Z',
  exercise: { id: `ex-${id}`, name, exercise_type: 'strength' },
});
const TODAY = {
  day_of_week: 1,
  day_name: 'Monday',
  is_rest_day: false,
  template: { id: 'tmpl1', name: 'Push day', exercises: [] },
  exercises: [planned('te1', 'Bench press'), planned('te2', 'Push-up')],
  already_checked_in: false,
  session_id: null,
};

type Tree = ReturnType<typeof renderScreen>;
const press = (tree: Tree, match: (p: Record<string, unknown>) => boolean) =>
  act(async () => {
    (findAll(tree, (p) => match(p) && typeof p.onPress === 'function')[0].props.onPress as () => void)();
  });
const openOnlySome = (tree: Tree) => press(tree, (p) => p.accessibilityLabel === `${en.gymLog.onlySome}. ${en.gymLog.onlySomeSub}`);
const benchPress = (tree: Tree) =>
  findAll(tree, (p) => p.accessibilityRole === 'checkbox' && String(p.accessibilityLabel).startsWith('Bench press'))[0];
const isCelebrating = (tree: Tree) => findAll(tree, (p) => p.nicePillLabel === en.gymLog.celebration.nicePill).length > 0;
const hasTitle = (tree: Tree, title: string) => findAll(tree, (p) => p.title === title).length > 0;
const switchToB = () => act(() => setQueueAccount('user-b'));

beforeEach(async () => {
  jest.clearAllMocks();
  mockLoggedToday = false;
  await setQueueAccount('user-a');
  (useToday as jest.Mock).mockReturnValue({ today: TODAY, loading: false, refetch: jest.fn() });
});

function renderAsA(): Tree {
  return renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <LogSessionScreen />
    </SafeAreaProvider>,
  );
}

test("the Only some sheet, its unticked exercise and the celebration go when B signs in", async () => {
  const tree = renderAsA();
  await openOnlySome(tree);
  await act(async () => (benchPress(tree).props.onPress as () => void)());
  await press(tree, (p) => p.title === en.gymSomeOfIt.log_one.replace('{{count}}', '1'));
  expect([hasTitle(tree, en.gymSomeOfIt.title), benchPress(tree).props.accessibilityState, isCelebrating(tree)]).toEqual([
    true,
    { checked: false },
    true,
  ]);

  await switchToB();
  expect([hasTitle(tree, en.gymSomeOfIt.title), hasTitle(tree, en.gymLog.title), isCelebrating(tree)]).toEqual([false, true, false]);
  await openOnlySome(tree);
  expect(benchPress(tree).props.accessibilityState).toEqual({ checked: true });
});

test("a save made by A does not hide that B has already logged today", async () => {
  const tree = renderAsA();
  await press(tree, (p) => p.title === en.gymLog.asPlanned);
  mockLoggedToday = true;

  await switchToB();
  expect(useToastStore.getState().current?.message).toBe(en.gymLog.alreadyLogged);
  expect(router.replace).toHaveBeenCalledWith('/(tabs)/gym');
});
