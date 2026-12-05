// Row 31: the Gym tab's TodayCard re-reads today's workout each time the tab regains
// focus. A failed background read keeps the card it already shows; a failed first load
// shows the load-failed notice; and a later focus whose read succeeds shows the fresh
// workout. Mounts the real card and useToday, with @/lib/api mocked and every focus
// callback captured.
import { TodayCard } from '@/components/gym/TodayCard';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, renderScreen } from './helpers';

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

const planned = (name: string) => ({
  day_of_week: 2,
  day_name: 'Tuesday',
  is_rest_day: false,
  template: { id: 'tpl1', name },
  exercises: [],
  already_checked_in: false,
  session_id: null,
});

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

const focus = async () => {
  act(() => mockFocusCallbacks.forEach((cb) => cb()));
  await settle();
};

beforeEach(() => {
  mockFocusCallbacks.clear();
  mockGetToday.mockReset();
});

test('a failed focus read keeps the loaded workout, and the next focus shows the fresh one', async () => {
  mockGetToday.mockResolvedValue(planned('Push day'));
  const tree = renderScreen(<TodayCard />);
  await settle();
  expect(allText(tree)).toContain('Push day');

  mockGetToday.mockClear();
  mockGetToday.mockRejectedValue(new Error('offline'));
  await focus();
  expect(mockGetToday).toHaveBeenCalledTimes(1);
  expect(allText(tree)).toContain('Push day');
  expect(allText(tree)).not.toContain(en.gym.loadFailed);

  mockGetToday.mockResolvedValue(planned('Leg day'));
  await focus();
  expect(mockGetToday).toHaveBeenCalledTimes(2);
  expect(allText(tree)).toContain('Leg day');
  expect(allText(tree)).not.toContain('Push day');
});

test('a failed first load shows the notice, and the next focus shows the workout', async () => {
  mockGetToday.mockRejectedValue(new Error('offline'));
  const tree = renderScreen(<TodayCard />);
  await settle();
  expect(allText(tree)).toContain(en.gym.loadFailed);

  mockGetToday.mockResolvedValue(planned('Push day'));
  await focus();
  expect(allText(tree)).toContain('Push day');
  expect(allText(tree)).not.toContain(en.gym.loadFailed);
});
