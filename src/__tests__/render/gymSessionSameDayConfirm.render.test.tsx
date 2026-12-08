// Row 31: the Gym session screen (src/app/gym/session.tsx) asks before it saves a
// second workout on a day already logged. Mounts the real screen with today's
// read and the save mocked.
import { Alert } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GymSessionScreen from '@/app/gym/session';
import { logGymSession } from '@/lib/data';
import { useToday } from '@/lib/data/gymSchedule';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen, tapHost } from './helpers';

const mockAddListener = jest.fn((_event: string, _cb: (e: unknown) => void) => jest.fn());
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useNavigation: () => ({ addListener: mockAddListener, dispatch: jest.fn() }),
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

function renderSession(alreadyLogged: boolean) {
  const today = {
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
    already_checked_in: alreadyLogged,
    session_id: alreadyLogged ? 's1' : null,
  };
  (useToday as jest.Mock).mockReturnValue({ today, loading: false, isError: false, refetch: jest.fn() });
  return renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GymSessionScreen />
    </SafeAreaProvider>,
  );
}
type Tree = ReturnType<typeof renderSession>;

const NOT_DONE = en.gymSession.rowNotDone.replace('{{name}}', 'Bench Press');
const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};
const tickAndFinish = async (tree: Tree) => {
  tapHost(tree, NOT_DONE);
  tapHost(tree, en.gymSession.finish);
  await settle();
};
const sheetShown = (tree: Tree) => findAll(tree, (p) => p.children === en.gymSession.alreadyLoggedBody).length > 0;

beforeEach(() => jest.clearAllMocks());

test('a day not yet logged saves at once, with no sheet', async () => {
  const tree = renderSession(false);
  await tickAndFinish(tree);
  expect(sheetShown(tree)).toBe(false);
  expect(logGymSession).toHaveBeenCalledTimes(1);
});

test('a logged day shows the sheet and saves nothing yet', async () => {
  const tree = renderSession(true);
  expect(sheetShown(tree)).toBe(false);
  await tickAndFinish(tree);
  expect(sheetShown(tree)).toBe(true);
  expect(findAll(tree, (p) => p.children === en.gymSession.alreadyLoggedTitle).length).toBeGreaterThan(0);
  expect(logGymSession).not.toHaveBeenCalled();
});

test('Cancel closes the sheet and saves nothing', async () => {
  const tree = renderSession(true);
  await tickAndFinish(tree);
  tapHost(tree, en.common.cancel);
  expect(sheetShown(tree)).toBe(false);
  expect(logGymSession).not.toHaveBeenCalled();
});

test('Save anyway closes the sheet and saves once', async () => {
  const tree = renderSession(true);
  await tickAndFinish(tree);
  tapHost(tree, en.gymSession.saveAnyway);
  expect(sheetShown(tree)).toBe(false);
  expect(logGymSession).toHaveBeenCalledTimes(1);
});

test('Save in the unsaved progress alert asks first on a logged day too', async () => {
  const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const tree = renderSession(true);
  tapHost(tree, NOT_DONE);
  const beforeRemove = mockAddListener.mock.calls.filter(([event]) => event === 'beforeRemove').at(-1)?.[1];
  act(() => beforeRemove?.({ preventDefault: jest.fn(), data: { action: {} } }));
  const buttons = alertSpy.mock.calls[0][2];
  act(() => buttons?.find((b) => b.text === en.gymSession.save)?.onPress?.());
  expect(sheetShown(tree)).toBe(true);
  expect(logGymSession).not.toHaveBeenCalled();
  alertSpy.mockRestore();
});
