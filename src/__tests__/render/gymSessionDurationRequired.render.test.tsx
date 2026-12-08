// Row 31: Finish on the Gym session screen (src/app/gym/session.tsx) refuses a
// cardio row whose required Duration is missing, out of range or not a number.
// ParameterForm leaves such a value out of the row's parameters, and the backend
// would refuse the rest with a 400, so the queued workout would be dropped.
// Mounts the real screen with the save mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GymSessionScreen from '@/app/gym/session';
import { useToastStore } from '@/components/display/toastStore';
import type { PlannedValues } from '@/components/gym/PlannedValuesForm';
import { api, type ExerciseLibraryItem } from '@/lib/api';
import { logGymSession } from '@/lib/data';
import { useToday } from '@/lib/data/gymSchedule';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, findAll, renderScreen, tapHost } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useNavigation: () => ({ addListener: jest.fn(() => jest.fn()) }),
  usePathname: () => '/gym/session',
  useFocusEffect: () => undefined,
}));
jest.mock('@/lib/data/gymSchedule', () => ({
  useToday: jest.fn(),
  useExercises: () => ({ exercises: [], loading: false, isError: false, refetch: jest.fn() }),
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
const TODAY = { is_rest_day: false, template: null, exercises: [], already_checked_in: false, session_id: null };

// The library's intensity-only cardio: a required Duration plus a select with a
// default, so the row always has parameters to send.
const JUMP_ROPE: ExerciseLibraryItem = {
  id: 'ex1',
  name: 'Jump Rope',
  muscle_group_primary: 'full body',
  muscle_groups_secondary: [],
  category: 'cardio',
  exercise_type: 'cardio',
  equipment: '',
  difficulty: '',
  description: '',
  met_value: 10,
  parameter_schema: {
    fields: [
      { key: 'duration_minutes', label: 'Duration', type: 'number', unit: 'min', required: true, default: 30, min: 1, max: 300 },
      {
        key: 'intensity',
        label: 'Intensity',
        type: 'select',
        required: false,
        default: 'moderate',
        options: [{ value: 'moderate', label: 'Moderate' }],
      },
    ],
    calorie_formula: 'met_fallback',
  },
};
const PLANNED: PlannedValues = { sets: 1 };

const toast = () => useToastStore.getState().current?.message;

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

beforeEach(() => {
  jest.clearAllMocks();
  useToastStore.setState({ current: null });
  jest.spyOn(api.gym, 'lastLogged').mockResolvedValue({ parameters: null } as never);
  jest.spyOn(api.gym, 'previewCalories').mockReturnValue(new Promise(() => {}));
});

async function finishWithDuration(typed: string) {
  (useToday as jest.Mock).mockReturnValue({ today: TODAY, loading: false, isError: false });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GymSessionScreen />
    </SafeAreaProvider>,
  );
  const picker = findAll(tree, (p) => typeof p.onPick === 'function')[0];
  act(() => (picker.props.onPick as (ex: ExerciseLibraryItem, planned: PlannedValues) => void)(JUMP_ROPE, PLANNED));
  const log = buttonWithTitle(tree, en.gymSession.log);
  act(() => (log?.props.onPress as () => void)());
  await settle();
  const duration = findAll(tree, (p) => p.label === 'Duration (min)' && typeof p.onChangeText === 'function')[0];
  act(() => (duration.props.onChangeText as (v: string) => void)(typed));
  tapHost(tree, en.gymSession.finish);
  await settle();
}

test.each(['0', '500', '-5', 'abc', ''])('Duration %p: Finish shows the message and sends nothing', async (typed) => {
  await finishWithDuration(typed);
  expect(toast()).toBe(en.gymSession.durationRequired);
  expect(logGymSession).not.toHaveBeenCalled();
});

test('a valid Duration: Finish sends the workout with it', async () => {
  await finishWithDuration('45');
  expect(logGymSession).toHaveBeenCalledTimes(1);
  expect(jest.mocked(logGymSession).mock.calls[0][1]?.exercises).toEqual([
    expect.objectContaining({ name: 'Jump Rope', parameters: { duration_minutes: 45, intensity: 'moderate' } }),
  ]);
  expect(toast()).toBe(en.gymSession.saved);
});
