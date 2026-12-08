// Row 31, round 1303: a set whose weight has no unit from the last session or the
// plan is saved in the user's weight unit, not always in kg. Mounts the real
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
// A plan weight with no unit and no history: the saved unit comes from the fallback.
const TODAY = {
  is_rest_day: false,
  template: { id: 't1', name: 'Push', estimated_duration_minutes: 45 },
  exercises: [
    {
      id: 'te1',
      exercise: { id: 'e1', name: 'Bench Press', exercise_type: 'strength' },
      planned_sets: 3,
      planned_reps: 8,
      planned_weight: 60,
      planned_weight_unit: null,
    },
  ],
  already_checked_in: false,
  session_id: null,
};

const units = useSettingsStore.getState().units;

beforeEach(() => jest.clearAllMocks());
afterEach(() => useSettingsStore.setState({ units }));

test.each(['lb', 'kg'] as const)("a set with no recorded unit is saved in the user's unit (%s)", async (weight) => {
  useSettingsStore.setState({ units: { ...units, weight } });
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
  expect(jest.mocked(logGymSession).mock.calls[0][1]?.exercises?.[0]).toMatchObject({ weight: 60, weight_unit: weight });
});
