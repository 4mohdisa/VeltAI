// PHASE4_ROWS.md row 31, hunt round 1442: the Gym session screen (src/app/gym/session.tsx)
// names a set's weight in the unit it saves it in, with a last log in the history. A last
// weight keeps the unit it was logged in; a last log with no weight leaves the plan's unit,
// else the user's. Checked on the weight boxes, the number pad caption and the save.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GymSessionScreen from '@/app/gym/session';
import type { GymSession } from '@/lib/api';
import { logGymSession } from '@/lib/data';
import { useToday } from '@/lib/data/gymSchedule';
import en from '@/lib/i18n/locales/en.json';
import { useSettingsStore } from '@/lib/settings/store';
import type { WeightUnit } from '@/lib/units';
import { act, allText, findAll, renderScreen, tapHost } from './render/helpers';

let mockHistory: GymSession[] = [];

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
  useGymRange: () => ({ sessions: mockHistory }),
}));
jest.mock('@/lib/data', () => ({ ...jest.requireActual('@/lib/data'), logGymSession: jest.fn() }));
jest.mock('@/lib/data/hooks', () => ({ ...jest.requireActual('@/lib/data/hooks'), hydrateGym: jest.fn(async () => undefined) }));
jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonList: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

// A planned 2 × 8 at 60 with no unit, so the plan never decides the unit.
const TODAY = {
  is_rest_day: false,
  template: { id: 't1', name: 'Push', estimated_duration_minutes: 45 },
  exercises: [
    {
      id: 'te1',
      exercise: { id: 'e1', name: 'Bench Press', exercise_type: 'strength' },
      planned_sets: 2,
      planned_reps: 8,
      planned_weight: 60,
      planned_weight_unit: null,
    },
  ],
  already_checked_in: false,
  session_id: null,
};

/** An earlier session that logged Bench Press as 2 sets, with or without a weight. */
const lastLog = (weight: number | null, weight_unit: WeightUnit | null): GymSession => ({
  id: 's0',
  user_id: 'u1',
  date: '2026-12-01',
  name: 'Push',
  notes: null,
  duration_minutes: 45,
  created_at: '2026-12-01T08:00:00Z',
  exercises: [
    { id: 'x0', session_id: 's0', name: 'Bench Press', sets: 2, reps: 8, weight, weight_unit, rest_seconds: null, notes: null },
  ],
});

const units = useSettingsStore.getState().units;

beforeEach(() => jest.clearAllMocks());
afterEach(() => {
  useSettingsStore.setState({ units });
  mockHistory = [];
});

test.each([
  ['no last log, a kg user', 'kg', [], 60, 'kg'],
  ['no last log, an lb user', 'lb', [], 60, 'lb'],
  ['a last log of 135 lb, a kg user', 'kg', [lastLog(135, 'lb')], 135, 'lb'],
  ['a last log with no weight, an lb user', 'lb', [lastLog(null, null)], 60, 'lb'],
] as const)('%s: the boxes, pad and save all use one unit', async (_, userUnit, history, weight, shown) => {
  useSettingsStore.setState({ units: { ...units, weight: userUnit } });
  mockHistory = [...history];
  (useToday as jest.Mock).mockReturnValue({ today: TODAY, loading: false, isError: false, refetch: jest.fn() });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GymSessionScreen />
    </SafeAreaProvider>,
  );

  expect(allText(tree).match(/"(kg|lb)"/g)).toEqual([`"${shown}"`, `"${shown}"`]);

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
  expect(jest.mocked(logGymSession).mock.calls[0][1]?.exercises?.[0]).toMatchObject({ weight, weight_unit: shown });
});
