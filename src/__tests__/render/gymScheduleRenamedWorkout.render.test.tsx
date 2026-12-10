// Row 31: a day chosen on My schedule keeps showing that choice over the read week. A
// workout renamed from the same screen (My workouts, then Edit workout, then back) must
// show its new name on that day too, not the name it had when the day was chosen.
// Mounts the real screen and hooks, with @/lib/api mocked and every focus callback captured.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import ScheduleScreen from '@/app/gym/schedule';
import { act, findAll, renderScreen } from './helpers';

const mockFocusCallbacks = new Set<() => void>();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => {
    mockFocusCallbacks.add(cb);
    jest.requireActual('react').useEffect(cb, [cb]);
  },
  Href: {},
}));

const mockGetTemplates = jest.fn();
jest.mock('@/lib/api', () => ({
  api: {
    gym: {
      getSchedule: async () => mockRestWeek,
      getTemplates: (...args: unknown[]) => mockGetTemplates(...args),
      setScheduleDay: async () => mockRestWeek,
    },
  },
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));

const mockRestWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((day_name, day_of_week) => ({
  day_of_week,
  day_name,
  is_rest_day: true,
  template_id: null,
  template: null,
}));
const LEG_DAY = {
  id: 't2',
  user_id: 'u1',
  name: 'Leg day',
  estimated_duration_minutes: null,
  created_at: '2026-11-01T00:00:00Z',
  updated_at: '2026-11-01T00:00:00Z',
  exercises: [],
};
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

const labels = (tree: ReturnType<typeof renderScreen>) =>
  findAll(tree, (p) => typeof p.accessibilityLabel === 'string' && typeof p.onPress === 'function').map(
    (n) => n.props.accessibilityLabel as string,
  );
const press = (tree: ReturnType<typeof renderScreen>, label: string) =>
  findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onPress === 'function')[0].props.onPress as () => void;

test('a workout renamed after a day was set to it shows its new name on that day', async () => {
  mockGetTemplates.mockResolvedValue([LEG_DAY]);
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ScheduleScreen />
    </SafeAreaProvider>,
  );
  await settle();

  await act(async () => press(tree, 'Tuesday, rest day')());
  await act(async () => press(tree, LEG_DAY.name)());
  await settle();
  expect(labels(tree)).toContain('Tuesday, Leg day');

  mockGetTemplates.mockResolvedValue([{ ...LEG_DAY, name: 'Leg day A' }]);
  act(() => mockFocusCallbacks.forEach((cb) => cb()));
  await settle();

  expect(labels(tree)).toContain('Tuesday, Leg day A');
  expect(labels(tree)).not.toContain('Tuesday, Leg day');
});
