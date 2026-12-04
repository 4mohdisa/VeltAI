// Row 31, round 1369: 'Nice' on the Gym log sheet's celebration
// (src/app/gym/log-session.tsx) leaves the sheet. With a screen behind it, it goes
// back to that screen; opened with nothing behind it, it goes to the Gym tab rather
// than leave the sheet on screen. Mocks as gymLogSheetGuard.render.test.tsx.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import LogSessionScreen from '@/app/gym/log-session';
import { useToday } from '@/lib/data/gymSchedule';
import { todayISO } from '@/lib/data/mappers';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen, tapHost } from './helpers';

const mockGym = { gymLoggedToday: false, lastGymDate: todayISO() };
let mockCanGoBack = true;

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => mockCanGoBack },
  Redirect: 'Redirect',
}));
jest.mock('@/lib/data/gymSchedule', () => ({ useToday: jest.fn() }));
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useGym: () => ({
    data: { streak: { current: 1, gymLoggedToday: mockGym.gymLoggedToday, lastGymDate: mockGym.lastGymDate }, loggedDays: [], frozenDates: [], sessions: [] },
    isLoading: false,
    error: null,
    refetch: jest.fn(),
  }),
  logGymSession: jest.fn(() => {
    mockGym.gymLoggedToday = true;
  }),
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));
jest.mock('@/components/display/StreakFlame', () => ({ StreakFlame: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const PLANNED = {
  is_rest_day: false,
  template: { id: 'tmpl1', name: 'Push day', exercises: [] },
  exercises: [
    {
      id: 'te1',
      planned_sets: 3,
      planned_reps: 10,
      planned_weight: 60,
      planned_weight_unit: 'kg',
      exercise: { id: 'ex1', name: 'Bench press', exercise_type: 'strength' },
    },
  ],
};

/** Log the plan, then tap 'Nice' on the celebration. */
function logAndTapNice() {
  (useToday as jest.Mock).mockReturnValue({ today: PLANNED, loading: false, refetch: jest.fn() });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <LogSessionScreen />
    </SafeAreaProvider>,
  );
  tapHost(tree, en.gymLog.asPlanned);
  const [card] = findAll(tree, (p) => typeof p.onNice === 'function');
  act(() => (card.props.onNice as () => void)());
}

beforeEach(() => {
  mockGym.gymLoggedToday = false;
  jest.clearAllMocks();
});

test("'Nice' with a screen behind the sheet goes back to it", () => {
  mockCanGoBack = true;
  logAndTapNice();
  expect(router.back).toHaveBeenCalledTimes(1);
  expect(router.replace).not.toHaveBeenCalled();
});

test("'Nice' with nothing behind the sheet goes to the Gym tab", () => {
  mockCanGoBack = false;
  logAndTapNice();
  expect(router.back).not.toHaveBeenCalled();
  expect(router.replace).toHaveBeenCalledWith('/(tabs)/gym');
});
