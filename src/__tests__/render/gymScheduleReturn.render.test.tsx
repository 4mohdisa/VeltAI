// Row 31: My schedule stays mounted under New workout, which saves and goes back. Coming
// back must read the workouts again, so the new one shows; and a quick second tap on the
// day picker's New workout must not open it twice. Mounts the real screen and hooks, with
// @/lib/api mocked and every focus callback captured.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import ScheduleScreen from '@/app/gym/schedule';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, findAll, renderScreen } from './helpers';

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
      setScheduleDay: jest.fn(),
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

async function renderSchedule() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ScheduleScreen />
    </SafeAreaProvider>,
  );
  await settle();
  return tree;
}

const pressFirst = (tree: Awaited<ReturnType<typeof renderSchedule>>, match: (label: string) => boolean) =>
  findAll(tree, (p) => typeof p.accessibilityLabel === 'string' && match(p.accessibilityLabel) && typeof p.onPress === 'function')[0]
    .props.onPress as () => void;

beforeEach(() => {
  mockFocusCallbacks.clear();
  mockGetTemplates.mockReset().mockResolvedValue([]);
});

test('coming back after New workout shows the new workout', async () => {
  const tree = await renderSchedule();
  expect(allText(tree)).not.toContain(LEG_DAY.name);

  mockGetTemplates.mockResolvedValue([LEG_DAY]);
  act(() => mockFocusCallbacks.forEach((cb) => cb()));
  await settle();

  expect(allText(tree)).toContain(LEG_DAY.name);
});

test("two taps on the day picker's New workout in one frame open it once", async () => {
  const tree = await renderSchedule();
  const openTuesday = pressFirst(tree, (label) => label.startsWith('Tuesday,'));
  await act(async () => openTuesday());

  const newWorkout = pressFirst(tree, (label) => label === en.gymTemplates.newWorkoutLabel);
  await act(async () => {
    newWorkout();
    newWorkout();
  });
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/gym/new-template');
});
