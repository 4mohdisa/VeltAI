// Gym session (src/app/gym/session.tsx), an exercise row's name, which opens that
// exercise's progress. Row 31 round 292: it pushed on every tap, so a double tap opened
// the progress screen twice. It now pushes once per visit, with the same route and query.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GymSessionScreen from '@/app/gym/session';
import { useToday } from '@/lib/data/gymSchedule';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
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

beforeEach(() => {
  jest.spyOn(router, 'canGoBack').mockReturnValue(true);
  (useToday as jest.Mock).mockReturnValue({ today: TODAY, loading: false, isError: false, refetch: jest.fn() });
});

afterEach(() => {
  jest.restoreAllMocks();
});

test("a double tap on an exercise's name opens its progress once", async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GymSessionScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  // The row's own press handler: the outermost node labelled View progress for Bench Press.
  const [name] = findAll(
    tree,
    (p) => p.accessibilityLabel === en.gymSession.viewProgress.replace('{{name}}', 'Bench Press') && typeof p.onPress === 'function',
  );
  expect(name).toBeDefined();
  await act(async () => {
    name.props.onPress();
    name.props.onPress();
  });
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/gym/exercise-progress?name=Bench%20Press');
});
