// Row 31, round 1305: the Gym session row summary (summaryOf in
// src/app/gym/session.tsx) shows a plan weight with no unit in the user's weight
// unit, the unit round 1303 saves it in, not always in kg.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GymSessionScreen from '@/app/gym/session';
import { useToday } from '@/lib/data/gymSchedule';
import { useSettingsStore } from '@/lib/settings/store';
import { allText, renderScreen } from './helpers';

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
jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonList: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const todayWith = (planned_weight_unit: string | null) => ({
  is_rest_day: false,
  template: { id: 't1', name: 'Push', estimated_duration_minutes: 45 },
  exercises: [
    {
      id: 'te1',
      exercise: { id: 'e1', name: 'Bench Press', exercise_type: 'strength' },
      planned_sets: 3,
      planned_reps: 8,
      planned_weight: 60,
      planned_weight_unit,
    },
  ],
  already_checked_in: false,
  session_id: null,
});

const units = useSettingsStore.getState().units;

afterEach(() => useSettingsStore.setState({ units }));

test.each([
  ['lb', null, '@ 60 lb'],
  ['kg', null, '@ 60 kg'],
  ['lb', 'kg', '@ 60 kg'],
] as const)('a %s user with plan unit %p sees %p', (weight, planUnit, shown) => {
  useSettingsStore.setState({ units: { ...units, weight } });
  (useToday as jest.Mock).mockReturnValue({ today: todayWith(planUnit), loading: false, isError: false, refetch: jest.fn() });
  const text = allText(
    renderScreen(
      <SafeAreaProvider initialMetrics={METRICS}>
        <GymSessionScreen />
      </SafeAreaProvider>,
    ),
  );
  expect(text).toContain(shown);
});
