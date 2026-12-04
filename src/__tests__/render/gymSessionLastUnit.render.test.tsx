// Row 31, round 1281: the Gym session screen (src/app/gym/session.tsx) prefills
// the sets with the weight an exercise was last logged with. That weight keeps the
// unit it was logged in: 135 lb last time must not be saved as 135 kg because
// today's plan is in kg. Mounts the real screen; the save is mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GymSessionScreen from '@/app/gym/session';
import type { GymSession } from '@/lib/api';
import { logGymSession } from '@/lib/data';
import { useToday } from '@/lib/data/gymSchedule';
import en from '@/lib/i18n/locales/en.json';
import { act, renderScreen, tapHost } from './helpers';

const mockSessions: GymSession[] = [];
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => false },
  useLocalSearchParams: () => ({ mode: 'ticklist' }),
  useNavigation: () => ({ addListener: jest.fn(() => jest.fn()) }),
  usePathname: () => '/gym/session',
}));
jest.mock('@/lib/data/gymSchedule', () => ({
  useToday: jest.fn(),
  useExercises: () => ({ exercises: [], loading: false, isError: false }),
}));
jest.mock('@/lib/data/gymRange', () => ({
  ...jest.requireActual('@/lib/data/gymRange'),
  useGymRange: () => ({ sessions: mockSessions }),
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
      exercise: { id: 'e1', name: 'Bench Press', exercise_type: 'strength' },
      planned_sets: 3,
      planned_reps: 8,
      planned_weight: 60,
      planned_weight_unit: 'kg',
    },
  ],
  already_checked_in: false,
  session_id: null,
};
const lastSession = (weight_unit: string | null): GymSession => ({
  id: 's1',
  user_id: 'u',
  date: '2026-12-01',
  name: null,
  notes: null,
  duration_minutes: null,
  created_at: '2026-12-01T10:00:00Z',
  exercises: [
    { id: 'x1', session_id: 's1', name: 'Bench Press', sets: 4, reps: 6, weight: 135, weight_unit, rest_seconds: null, notes: null },
  ],
});

async function finishWithLast(weightUnit: string | null) {
  mockSessions.splice(0, mockSessions.length, lastSession(weightUnit));
  (useToday as jest.Mock).mockReturnValue({ today: TODAY, loading: false, isError: false, revalidate: jest.fn() });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GymSessionScreen />
    </SafeAreaProvider>,
  );
  tapHost(tree, en.gymSession.finish);
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  return jest.mocked(logGymSession).mock.calls[0][1]?.exercises?.[0];
}

beforeEach(() => jest.clearAllMocks());

test('a weight last logged in lb is saved in lb, not in the plan unit', async () => {
  expect(await finishWithLast('lb')).toMatchObject({ sets: 4, reps: 6, weight: 135, weight_unit: 'lb' });
});

test('a last weight with no recorded unit keeps the plan unit', async () => {
  expect(await finishWithLast(null)).toMatchObject({ weight: 135, weight_unit: 'kg' });
});
