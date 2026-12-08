// Row 31: Finish on the Gym session screen (src/app/gym/session.tsx) refuses a
// session with nothing ticked. Mounts the real screen with the save mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GymSessionScreen from '@/app/gym/session';
import { useToastStore } from '@/components/display/toastStore';
import { track } from '@/lib/analytics';
import { logGymSession } from '@/lib/data';
import { useToday } from '@/lib/data/gymSchedule';
import en from '@/lib/i18n/locales/en.json';
import { act, renderScreen, tapHost } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useNavigation: () => ({ addListener: jest.fn(() => jest.fn()) }),
  usePathname: () => '/gym/session',
  useFocusEffect: () => undefined,
}));
jest.mock('@/lib/analytics', () => ({ ...jest.requireActual('@/lib/analytics'), track: jest.fn() }));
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
      exercise: { id: 'ex1', name: 'Bench Press', exercise_type: 'strength' },
      planned_sets: 3,
      planned_reps: 8,
      planned_weight: 60,
      planned_weight_unit: 'kg',
    },
  ],
  already_checked_in: false,
  session_id: null,
};

function renderSession() {
  (useToday as jest.Mock).mockReturnValue({ today: TODAY, loading: false, isError: false });
  return renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GymSessionScreen />
    </SafeAreaProvider>,
  );
}
const toast = () => useToastStore.getState().current?.message;

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

beforeEach(() => jest.clearAllMocks());

test('nothing ticked: Finish shows the message and saves nothing', async () => {
  const tree = renderSession();
  tapHost(tree, en.gymSession.finish);
  await settle();
  expect(toast()).toBe(en.gymSession.nothingTicked);
  expect(logGymSession).not.toHaveBeenCalled();
  expect(track).not.toHaveBeenCalled();
});

test('one exercise ticked: Finish saves it exactly once', async () => {
  const tree = renderSession();
  tapHost(tree, en.gymSession.rowNotDone.replace('{{name}}', 'Bench Press'));
  tapHost(tree, en.gymSession.finish);
  await settle();
  expect(logGymSession).toHaveBeenCalledTimes(1);
  expect(jest.mocked(logGymSession).mock.calls[0][1]?.exercises).toEqual([expect.objectContaining({ name: 'Bench Press' })]);
  expect(toast()).toBe(en.gymSession.saved);
});
