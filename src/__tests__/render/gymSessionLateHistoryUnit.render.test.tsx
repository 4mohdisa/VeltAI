// Hunt round 1463: the Gym session screen (src/app/gym/session.tsx) seeds a row's sets
// once, when it is opened, but read the weight unit again from the latest history on
// every render and at save. When the 90-day history read landed after a row was opened
// from a plan in kg, and the exercise was last logged in lb, the 60 seeded from the plan
// was saved as 60 lb. The unit is now kept with the sets it was seeded with.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GymSessionScreen from '@/app/gym/session';
import { logGymSession } from '@/lib/data';
import { useToday } from '@/lib/data/gymSchedule';
import en from '@/lib/i18n/locales/en.json';
import { useSettingsStore } from '@/lib/settings/store';
import { act, allText, renderScreen, tapHost } from './helpers';

// The range read as a store, as useGymRange is: its result landing re-renders the screen.
let mockHistory: unknown[] = [];
const mockListeners = new Set<() => void>();
const historyLands = (sessions: unknown[]) => {
  mockHistory = sessions;
  mockListeners.forEach((l) => l());
};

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
  useGymRange: () => ({
    sessions: jest.requireActual<typeof import('react')>('react').useSyncExternalStore(
      (l: () => void) => {
        mockListeners.add(l);
        return () => mockListeners.delete(l);
      },
      () => mockHistory,
    ),
  }),
}));
jest.mock('@/lib/data', () => ({ ...jest.requireActual('@/lib/data'), logGymSession: jest.fn() }));
jest.mock('@/lib/data/hooks', () => ({ ...jest.requireActual('@/lib/data/hooks'), hydrateGym: jest.fn(async () => undefined) }));
jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonList: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const today = {
  is_rest_day: false,
  template: { id: 't1', name: 'Push', estimated_duration_minutes: 45 },
  exercises: [
    {
      id: 'te1',
      exercise: { id: 'e1', name: 'Bench Press', exercise_type: 'strength' },
      planned_sets: 2,
      planned_reps: 8,
      planned_weight: 60,
      planned_weight_unit: 'kg',
    },
  ],
  already_checked_in: false,
  session_id: null,
};

const lastLoggedInLb = {
  id: 's0',
  date: '2026-12-01',
  exercises: [{ name: 'Bench Press', sets: 3, reps: 5, weight: 135, weight_unit: 'lb' }],
};

const units = useSettingsStore.getState().units;
const screen = (
  <SafeAreaProvider initialMetrics={METRICS}>
    <GymSessionScreen />
  </SafeAreaProvider>
);

beforeEach(() => {
  jest.clearAllMocks();
  mockHistory = [];
  useSettingsStore.setState({ units: { ...units, weight: 'kg' } });
  (useToday as jest.Mock).mockReturnValue({ today, loading: false, isError: false, refetch: jest.fn() });
});
afterEach(() => useSettingsStore.setState({ units }));

test('sets opened before the history arrives keep the unit they were seeded in', async () => {
  const tree = renderScreen(screen);
  tapHost(tree, en.gymSession.log);
  expect(allText(tree).match(/"(kg|lb)"/g)).toEqual(['"kg"', '"kg"']);

  act(() => historyLands([lastLoggedInLb]));
  expect(allText(tree).match(/"(kg|lb)"/g)).toEqual(['"kg"', '"kg"']);

  tapHost(tree, en.gymSession.finish);
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  expect(jest.mocked(logGymSession).mock.calls[0][1]?.exercises?.[0]).toMatchObject({ weight: 60, weight_unit: 'kg' });
});

test('a row opened after the history arrives is seeded and saved in the last unit', async () => {
  mockHistory = [lastLoggedInLb];
  const tree = renderScreen(screen);
  tapHost(tree, en.gymSession.log);
  expect(allText(tree).match(/"(kg|lb)"/g)).toEqual(['"lb"', '"lb"', '"lb"']);

  tapHost(tree, en.gymSession.finish);
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  expect(jest.mocked(logGymSession).mock.calls[0][1]?.exercises?.[0]).toMatchObject({ weight: 135, weight_unit: 'lb' });
});
