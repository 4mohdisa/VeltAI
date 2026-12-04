// Row 31: the Gym log sheet (src/app/gym/log-session.tsx), which the Gym tab and
// the + menu both open, saves a session only once a gym read says today is not
// logged. A loading or failed read, or a logged day, never reaches a save.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import LogSessionScreen from '@/app/gym/log-session';
import { logGymSession } from '@/lib/data';
import { useToday } from '@/lib/data/gymSchedule';
import { todayISO } from '@/lib/data/mappers';
import { useSettingsStore } from '@/lib/settings/store';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen, tapHost } from './helpers';

const mockGym = { isLoading: false, error: null as Error | null, gymLoggedToday: false, lastGymDate: todayISO() };
const mockRefetchGym = jest.fn();
// The real useGym renders again when its read lands; this tells the mock's readers the same.
const mockGymRead = { version: 0, listeners: new Set<() => void>() };
const mockSubscribeToGymRead = (listener: () => void) => {
  mockGymRead.listeners.add(listener);
  return () => mockGymRead.listeners.delete(listener);
};

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  Redirect: 'Redirect',
}));
jest.mock('@/lib/data/gymSchedule', () => ({ useToday: jest.fn() }));
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useGym: () => {
    jest.requireActual('react').useSyncExternalStore(mockSubscribeToGymRead, () => mockGymRead.version);
    return {
      data: { streak: { current: 1, gymLoggedToday: mockGym.gymLoggedToday, lastGymDate: mockGym.lastGymDate }, loggedDays: [], frozenDates: [], sessions: [] },
      isLoading: mockGym.isLoading,
      error: mockGym.error,
      refetch: mockRefetchGym,
    };
  },
  // As the real one does, the save marks today as logged at once.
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
const REST_DAY = { is_rest_day: true, template: null, exercises: [] };

const refetchToday = jest.fn();

function renderSheet(today: object = PLANNED) {
  (useToday as jest.Mock).mockReturnValue({ today, loading: false, refetch: refetchToday });
  return renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <LogSessionScreen />
    </SafeAreaProvider>,
  );
}
type Tree = ReturnType<typeof renderSheet>;

const SOME_TILE = `${en.gymLog.onlySome}. ${en.gymLog.onlySomeSub}`;
const LOG_ONE = en.gymSomeOfIt.log_one.replace('{{count}}', '1');

const redirects = (tree: Tree) => findAll(tree, (p) => p.href !== undefined);

/** No save button, no tile that leads to one, and no redirect to the session screen. */
function expectNoWayToSave(tree: Tree) {
  for (const label of [en.gymLog.asPlanned, SOME_TILE, `${en.gymLog.somethingElse}. ${en.gymLog.somethingElseSub}`]) {
    expect(findAll(tree, (p) => p.accessibilityLabel === label)).toHaveLength(0);
  }
  expect(redirects(tree)).toHaveLength(0);
  expect(logGymSession).not.toHaveBeenCalled();
}

beforeEach(() => {
  Object.assign(mockGym, { isLoading: false, error: null, gymLoggedToday: false, lastGymDate: todayISO() });
  jest.clearAllMocks();
});

test('loaded: a tap saves one session, and a second tap saves nothing more', () => {
  const tree = renderSheet();
  tapHost(tree, en.gymLog.asPlanned);
  expect(logGymSession).toHaveBeenCalledTimes(1);

  const button = tapHost(tree, en.gymLog.asPlanned);
  expect(button.props.accessibilityState).toMatchObject({ disabled: true });
  expect(logGymSession).toHaveBeenCalledTimes(1);
});

test('loaded: two taps in the same frame save one session', () => {
  const tree = renderSheet();
  const press = findAll(tree, (p) => p.accessibilityRole === 'button' && p.accessibilityLabel === en.gymLog.asPlanned)[0]
    .props.onPress as () => void;
  act(() => {
    press();
    press();
  });
  expect(logGymSession).toHaveBeenCalledTimes(1);
});

test('loaded: Only some of it also saves once', () => {
  const tree = renderSheet();
  tapHost(tree, SOME_TILE);
  tapHost(tree, LOG_ONE);
  const button = tapHost(tree, LOG_ONE);
  expect(button.props.accessibilityState).toMatchObject({ disabled: true });
  expect(logGymSession).toHaveBeenCalledTimes(1);
});

test('loaded: a rest day opens the session screen', () => {
  expect(redirects(renderSheet(REST_DAY)).length).toBeGreaterThan(0);
});

test.each([
  ['a planned day', PLANNED],
  ['a rest day', REST_DAY],
])('loading: %s offers no way to save', (_label, today) => {
  mockGym.isLoading = true;
  expectNoWayToSave(renderSheet(today));
});

test.each([
  ['a planned day', PLANNED],
  ['a rest day', REST_DAY],
])('failed: %s offers no way to save, and Try again reads the gym data and the day', (_label, today) => {
  mockGym.error = new Error('Network request failed');
  const tree = renderSheet(today);
  expectNoWayToSave(tree);
  tapHost(tree, en.common.tryAgain);
  expect(mockRefetchGym).toHaveBeenCalledTimes(1);
  expect(refetchToday).toHaveBeenCalledTimes(1);
});

test('failed, then read: the save works again', () => {
  mockGym.error = new Error('Network request failed');
  const tree = renderSheet();
  act(() => {
    mockGym.error = null;
    mockGymRead.version += 1;
    mockGymRead.listeners.forEach((listener) => listener());
  });
  tapHost(tree, en.gymLog.asPlanned);
  expect(logGymSession).toHaveBeenCalledTimes(1);
});

test('logged today: the sheet offers no way to save and goes to the Gym tab', () => {
  mockGym.gymLoggedToday = true;
  expectNoWayToSave(renderSheet());
  expect(router.replace).toHaveBeenCalledWith('/(tabs)/gym');
});

test('logged before midnight: the new day can be saved', () => {
  Object.assign(mockGym, { gymLoggedToday: true, lastGymDate: '2000-01-01' });
  const tree = renderSheet();
  expect(router.replace).not.toHaveBeenCalled();
  tapHost(tree, en.gymLog.asPlanned);
  expect(logGymSession).toHaveBeenCalledTimes(1);
});

test('the celebration shows the volume in the user\'s weight unit', () => {
  const units = useSettingsStore.getState().units;
  useSettingsStore.setState({ units: { ...units, weight: 'lb' } });
  try {
    const tree = renderSheet();
    tapHost(tree, en.gymLog.asPlanned);
    // 3 × 10 × 60 kg = 1,800 kg = 3,968.3 lb.
    expect(findAll(tree, (p) => p.volume !== undefined)[0].props.volume).toBe('3,968.3 lb');
  } finally {
    useSettingsStore.setState({ units });
  }
});

test('a plan with no sets or minutes logs no duration, and the celebration shows none', () => {
  const tree = renderSheet({
    ...PLANNED,
    exercises: [{ ...PLANNED.exercises[0], planned_sets: null, planned_reps: null, planned_weight: null }],
  });
  tapHost(tree, en.gymLog.asPlanned);
  expect(jest.mocked(logGymSession).mock.calls[0][0]).toEqual({ durationMin: undefined });
  expect(findAll(tree, (p) => p.time !== undefined)[0].props.time).toBe('—');
});

test('bug 1293: an lb plan shows its lb volume, rounded once, not rounded in kg first', () => {
  const units = useSettingsStore.getState().units;
  useSettingsStore.setState({ units: { ...units, weight: 'lb' } });
  try {
    const tree = renderSheet({
      ...PLANNED,
      exercises: [{ ...PLANNED.exercises[0], planned_weight: 135, planned_weight_unit: 'lb' }],
    });
    tapHost(tree, en.gymLog.asPlanned);
    // 3 × 10 × 135 lb = 4,050 lb; rounding to 1,837 kg first showed 4,049.9 lb.
    expect(findAll(tree, (p) => p.volume !== undefined)[0].props.volume).toBe('4,050 lb');
  } finally {
    useSettingsStore.setState({ units });
  }
});
