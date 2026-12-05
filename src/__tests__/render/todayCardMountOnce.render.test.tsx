// Row 31, round 1534: the Gym tab's TodayCard reads today's workout once when it mounts.
// Its focus re-read is for a return from another screen; the first focus is the mount,
// which already reads. Mounts the real card and useToday, with @/lib/api mocked and every
// focus callback captured.
import { TodayCard } from '@/components/gym/TodayCard';
import { act, renderScreen } from './helpers';

const mockFocusCallbacks = new Set<() => void>();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: (cb: () => void) => {
    mockFocusCallbacks.add(cb);
    jest.requireActual('react').useEffect(cb, [cb]);
  },
}));

const mockGetToday = jest.fn();
jest.mock('@/lib/api', () => ({
  api: { gym: { getToday: (...args: unknown[]) => mockGetToday(...args) } },
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

test('mounting reads once, and a return to the tab reads again', async () => {
  mockGetToday.mockResolvedValue({
    day_of_week: 2,
    day_name: 'Tuesday',
    is_rest_day: true,
    template: null,
    exercises: [],
    already_checked_in: false,
    session_id: null,
  });
  renderScreen(<TodayCard />);
  await settle();
  expect(mockGetToday).toHaveBeenCalledTimes(1);

  act(() => mockFocusCallbacks.forEach((cb) => cb()));
  await settle();
  expect(mockGetToday).toHaveBeenCalledTimes(2);
});
