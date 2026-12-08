// Row 31: a save on the Gym session screen (src/app/gym/session.tsx) that leaves
// the screen open unticks every exercise, so the next Finish cannot send the same
// ones again. Mounts the real screen with nothing to go back to; the save is mocked.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GymSessionScreen from '@/app/gym/session';
import { useToastStore } from '@/components/display/toastStore';
import { logGymSession } from '@/lib/data';
import { useToday } from '@/lib/data/gymSchedule';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen, tapHost } from './helpers';

const mockParams: { mode?: string } = {};
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => false },
  useLocalSearchParams: () => mockParams,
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
const planned = (id: string, name: string) => ({
  id,
  exercise: { id, name, exercise_type: 'strength' },
  planned_sets: 3,
  planned_reps: 8,
  planned_weight: 60,
  planned_weight_unit: 'kg',
});
const TODAY = {
  is_rest_day: false,
  template: { id: 't1', name: 'Push', estimated_duration_minutes: 45 },
  exercises: [planned('te1', 'Bench Press'), planned('te2', 'Shoulder Press')],
  already_checked_in: false,
  session_id: null,
};

function renderSession() {
  (useToday as jest.Mock).mockReturnValue({ today: TODAY, loading: false, isError: false, refetch: jest.fn() });
  return renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GymSessionScreen />
    </SafeAreaProvider>,
  );
}
type Tree = ReturnType<typeof renderSession>;

const done = (name: string) => en.gymSession.rowDone.replace('{{name}}', name);
const notDone = (name: string) => en.gymSession.rowNotDone.replace('{{name}}', name);
const isTicked = (tree: Tree, name: string) => findAll(tree, (p) => p.accessibilityLabel === done(name)).length > 0;
const tick = (tree: Tree, name: string) => tapHost(tree, notDone(name));
const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};
const finish = async (tree: Tree) => {
  tapHost(tree, en.gymSession.finish);
  await settle();
};
const toast = () => useToastStore.getState().current?.message;
const savedNames = () => jest.mocked(logGymSession).mock.calls.map(([, workout]) => workout?.exercises?.map((e) => e.name));

beforeEach(() => {
  jest.clearAllMocks();
  delete mockParams.mode;
});

test('a save that leaves the screen open unticks the exercise', async () => {
  const tree = renderSession();
  tick(tree, 'Bench Press');
  expect(isTicked(tree, 'Bench Press')).toBe(true);
  await finish(tree);
  expect(savedNames()).toEqual([['Bench Press']]);
  expect(toast()).toBe(en.gymSession.saved);
  expect(router.back).not.toHaveBeenCalled();
  expect(isTicked(tree, 'Bench Press')).toBe(false);
});

test('Finish straight after shows the nothing ticked message and saves nothing', async () => {
  const tree = renderSession();
  tick(tree, 'Bench Press');
  await finish(tree);
  await finish(tree);
  expect(toast()).toBe(en.gymSession.nothingTicked);
  expect(logGymSession).toHaveBeenCalledTimes(1);
});

test('a second save sends only what was ticked since the first', async () => {
  const tree = renderSession();
  tick(tree, 'Bench Press');
  await finish(tree);
  tick(tree, 'Shoulder Press');
  await finish(tree);
  expect(savedNames()).toEqual([['Bench Press'], ['Shoulder Press']]);
});

test('exercises that open already ticked are unticked too', async () => {
  mockParams.mode = 'ticklist';
  const tree = renderSession();
  expect(isTicked(tree, 'Bench Press')).toBe(true);
  await finish(tree);
  expect(isTicked(tree, 'Bench Press')).toBe(false);
  expect(isTicked(tree, 'Shoulder Press')).toBe(false);
  await finish(tree);
  expect(logGymSession).toHaveBeenCalledTimes(1);
});
