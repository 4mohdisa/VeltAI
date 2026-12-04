// PHASE4_ROWS.md row 31, round 1388: "It went as planned" on the gym log sheet
// (src/app/gym/log-session.tsx) saves each planned exercise by name. One with no exercise
// name used to be stored as the English 'Exercise' whatever the app language; it now takes
// gymSession.exerciseFallback, as the sheet's own rows and /gym/session do.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import LogSessionScreen from '@/app/gym/log-session';
import { logGymSession } from '@/lib/data';
import { useToday } from '@/lib/data/gymSchedule';
import i18n from '@/lib/i18n';
import es from '@/lib/i18n/locales/es.json';
import { act, buttonWithTitle, renderScreen } from './helpers';

jest.mock('@/lib/data/gymSchedule', () => ({ useToday: jest.fn() }));
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  logGymSession: jest.fn(),
  useGym: () => ({
    data: { streak: { gymLoggedToday: false }, loggedDays: [], frozenDates: [], sessions: [] },
    isLoading: false,
    error: null,
    refetch: jest.fn(),
  }),
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const TODAY = {
  day_of_week: 1,
  day_name: 'Monday',
  is_rest_day: false,
  template: { id: 'tmpl1', name: 'Push day', exercises: [] },
  exercises: [
    {
      id: 'te1',
      template_id: 'tmpl1',
      exercise_id: 'ex-gone',
      planned_sets: 3,
      planned_reps: 10,
      planned_weight: null,
      planned_weight_unit: null,
      planned_duration_minutes: null,
      rest_seconds: null,
      sort_order: 0,
      created_at: '2026-11-01T00:00:00Z',
      exercise: null,
    },
  ],
  already_checked_in: false,
  session_id: null,
};

beforeEach(() => {
  jest.mocked(logGymSession).mockClear();
  (useToday as jest.Mock).mockReturnValue({ today: TODAY, loading: false, refetch: jest.fn() });
});

afterEach(async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
});

test('a planned exercise with no name is saved under the fallback in the app language', async () => {
  await act(async () => {
    await i18n.changeLanguage('es');
  });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <LogSessionScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    (buttonWithTitle(tree, es.gymLog.asPlanned)!.props.onPress as () => void)();
  });

  expect(logGymSession).toHaveBeenCalledTimes(1);
  const workout = jest.mocked(logGymSession).mock.calls[0][1];
  expect(workout?.exercises?.map((e) => e.name)).toEqual([es.gymSession.exerciseFallback]);
});
