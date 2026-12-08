// Row 31, round 1351: a set seeded from the last session keeps that session's unit.
// A last weight logged with no unit is in the user's weight unit, as in
// gymSessionNewSetUnit.render.test.tsx, never in the plan's unit. Mounts the real
// Gym session screen (src/app/gym/session.tsx); the save is mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GymSessionScreen from '@/app/gym/session';
import { logGymSession } from '@/lib/data';
import { useToday } from '@/lib/data/gymSchedule';
import en from '@/lib/i18n/locales/en.json';
import { useSettingsStore } from '@/lib/settings/store';
import { act, renderScreen, tapHost } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => false },
  useLocalSearchParams: () => ({ mode: 'ticklist' }),
  useNavigation: () => ({ addListener: jest.fn(() => jest.fn()) }),
  usePathname: () => '/gym/session',
  useFocusEffect: () => undefined,
}));
jest.mock('@/lib/data/gymSchedule', () => ({
  useToday: jest.fn(),
  useExercises: () => ({ exercises: [], loading: false, isError: false }),
}));
// The last session logged 80 with no unit.
jest.mock('@/lib/data/gymRange', () => ({
  ...jest.requireActual('@/lib/data/gymRange'),
  useGymRange: () => ({
    sessions: [
      {
        id: 's1',
        date: '2026-11-20',
        exercises: [{ id: 'x1', session_id: 's1', name: 'Bench Press', sets: 3, reps: 8, weight: 80, weight_unit: null }],
      },
    ],
  }),
}));
jest.mock('@/lib/data', () => ({ ...jest.requireActual('@/lib/data'), logGymSession: jest.fn() }));
jest.mock('@/lib/data/hooks', () => ({ ...jest.requireActual('@/lib/data/hooks'), hydrateGym: jest.fn(async () => undefined) }));
jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonList: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
// The plan is in lb.
const TODAY = {
  is_rest_day: false,
  template: { id: 't1', name: 'Push', estimated_duration_minutes: 45 },
  exercises: [
    {
      id: 'te1',
      exercise: { id: 'e1', name: 'Bench Press', exercise_type: 'strength' },
      planned_sets: 3,
      planned_reps: 8,
      planned_weight: 135,
      planned_weight_unit: 'lb',
    },
  ],
  already_checked_in: false,
  session_id: null,
};

const units = useSettingsStore.getState().units;

afterEach(() => useSettingsStore.setState({ units }));

test("a last weight with no unit is saved in the user's unit, not the plan's", async () => {
  useSettingsStore.setState({ units: { ...units, weight: 'kg' } });
  (useToday as jest.Mock).mockReturnValue({ today: TODAY, loading: false, isError: false, refetch: jest.fn() });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GymSessionScreen />
    </SafeAreaProvider>,
  );
  tapHost(tree, en.gymSession.finish);
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  expect(jest.mocked(logGymSession).mock.calls[0][1]?.exercises?.[0]).toMatchObject({ weight: 80, weight_unit: 'kg' });
});
