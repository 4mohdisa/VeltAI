// PHASE4_ROWS.md row 31, hunt round 1439: the Gym session screen (src/app/gym/session.tsx)
// saves a set's weight in the unit of the last log or plan, else the user's weight unit,
// but its value boxes and number pad always said kg. An lb user, or a plan in lb, typed
// a figure under "kg" that was saved as lb. The boxes and pad now name the saved unit.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GymSessionScreen from '@/app/gym/session';
import { logGymSession } from '@/lib/data';
import { useToday } from '@/lib/data/gymSchedule';
import en from '@/lib/i18n/locales/en.json';
import { useSettingsStore } from '@/lib/settings/store';
import type { WeightUnit } from '@/lib/units';
import { act, allText, findAll, renderScreen, tapHost } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => false },
  useLocalSearchParams: () => ({ mode: 'adjust' }),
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

const todayWith = (planUnit: WeightUnit | null) => ({
  is_rest_day: false,
  template: { id: 't1', name: 'Push', estimated_duration_minutes: 45 },
  exercises: [
    {
      id: 'te1',
      exercise: { id: 'e1', name: 'Bench Press', exercise_type: 'strength' },
      planned_sets: 2,
      planned_reps: 8,
      planned_weight: 60,
      planned_weight_unit: planUnit,
    },
  ],
  already_checked_in: false,
  session_id: null,
});

const units = useSettingsStore.getState().units;

beforeEach(() => jest.clearAllMocks());
afterEach(() => useSettingsStore.setState({ units }));

test.each([
  ['lb', null, 'lb'],
  ['kg', null, 'kg'],
  ['kg', 'lb', 'lb'],
  ['lb', 'kg', 'kg'],
] as const)('a %s user with a plan in %s sees and saves %s', async (userUnit, planUnit, shown) => {
  useSettingsStore.setState({ units: { ...units, weight: userUnit } });
  (useToday as jest.Mock).mockReturnValue({ today: todayWith(planUnit), loading: false, isError: false, refetch: jest.fn() });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GymSessionScreen />
    </SafeAreaProvider>,
  );

  // Each set's weight box names one unit, the one the set is saved in.
  const boxUnits = allText(tree).match(/"(kg|lb)"/g);
  expect(boxUnits).toEqual([`"${shown}"`, `"${shown}"`]);

  const label = en.gymSession.setWeightLabel.replace('{{n}}', '1');
  const [box] = findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onPress === 'function');
  act(() => (box.props.onPress as () => void)());
  const [pad] = findAll(tree, (p) => typeof p.onDone === 'function' && typeof p.label === 'string');
  expect(pad.props.label).toBe(en.gymSession.padWeightUnit.replace('{{unit}}', shown));
  act(() => (pad.props.onDone as () => void)());

  tapHost(tree, en.gymSession.finish);
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  expect(jest.mocked(logGymSession).mock.calls[0][1]?.exercises?.[0]).toMatchObject({ weight: 60, weight_unit: shown });
});
