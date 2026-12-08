// PHASE4_ROWS.md row 31, hunt round 1038: a workout ticked on the Gym session screen
// (src/app/gym/session.tsx) belongs to the account it was ticked under. When another
// account signs in directly, the screen starts afresh, and a Finish still reading the gym
// status when that happens saves nothing. Same harness as gymSessionTicksReset; the real
// queue tells of the account.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GymSessionScreen from '@/app/gym/session';
import { useToastStore } from '@/components/display/toastStore';
import { logGymSession } from '@/lib/data';
import { useToday } from '@/lib/data/gymSchedule';
import { hydrateGym } from '@/lib/data/hooks';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, findAll, renderScreen, tapHost } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => false },
  useLocalSearchParams: () => ({}),
  useNavigation: () => ({ addListener: jest.fn(() => jest.fn()) }),
  usePathname: () => '/gym/session',
  useFocusEffect: () => undefined,
}));
jest.mock('@/lib/data/gymSchedule', () => ({
  useToday: jest.fn(),
  useExercises: () => ({ exercises: [], loading: false, isError: false }),
}));
jest.mock('@/lib/data/gymRange', () => ({
  ...jest.requireActual('@/lib/data/gymRange'),
  useGymRange: () => ({ sessions: [] }),
}));
jest.mock('@/lib/data', () => ({ ...jest.requireActual('@/lib/data'), logGymSession: jest.fn() }));
jest.mock('@/lib/data/hooks', () => ({ ...jest.requireActual('@/lib/data/hooks'), hydrateGym: jest.fn(async () => undefined) }));
jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonList: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const TODAY = {
  is_rest_day: false,
  template: { id: 't1', name: 'Push', estimated_duration_minutes: 45 },
  exercises: [
    {
      id: 'te1',
      exercise: { id: 'te1', name: 'Bench Press', exercise_type: 'strength' },
      planned_sets: 3,
      planned_reps: 8,
      planned_weight: 60,
      planned_weight_unit: 'kg',
    },
  ],
  already_checked_in: false,
  session_id: null,
};

type Tree = ReturnType<typeof renderScreen>;
const isTicked = (tree: Tree) =>
  findAll(tree, (p) => p.accessibilityLabel === en.gymSession.rowDone.replace('{{name}}', 'Bench Press')).length > 0;
const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

beforeEach(async () => {
  jest.clearAllMocks();
  await setQueueAccount('user-a');
  (useToday as jest.Mock).mockReturnValue({ today: TODAY, loading: false, isError: false, refetch: jest.fn() });
});

function tickedAsA(): Tree {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GymSessionScreen />
    </SafeAreaProvider>,
  );
  tapHost(tree, en.gymSession.rowNotDone.replace('{{name}}', 'Bench Press'));
  expect(isTicked(tree)).toBe(true);
  return tree;
}

test("A's ticks go when B signs in, so B's Finish saves nothing of A's", async () => {
  const tree = tickedAsA();
  await act(() => setQueueAccount('user-b'));

  expect(isTicked(tree)).toBe(false);
  tapHost(tree, en.gymSession.finish);
  await settle();
  expect(useToastStore.getState().current?.message).toBe(en.gymSession.nothingTicked);
  expect(logGymSession).not.toHaveBeenCalled();
});

test("a Finish still reading the gym status when B signs in does not save A's workout", async () => {
  let answer: () => void = () => undefined;
  jest.mocked(hydrateGym).mockReturnValueOnce(new Promise<void>((resolve) => (answer = resolve)));
  const tree = tickedAsA();
  tapHost(tree, en.gymSession.finish);

  await act(() => setQueueAccount('user-b'));
  await act(async () => answer());
  await settle();
  expect(logGymSession).not.toHaveBeenCalled();
});
