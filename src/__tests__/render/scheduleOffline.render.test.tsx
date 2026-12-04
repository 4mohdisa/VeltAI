// PHASE4_ROWS.md row 31, round 1381: a day chosen on My schedule (src/app/gym/schedule.tsx)
// with no connection is queued and sent once the connection is back, as a logged meal is.
// A refusal still rolls the row back, and an answer that comes after a sign out says nothing.
// ApiError and the transport checks are the real ones, the gym calls mocked; the queue is real.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import ScheduleScreen from '@/app/gym/schedule';
import { useToastStore } from '@/components/display/toastStore';
import { ApiError } from '@/lib/api';
import en from '@/lib/i18n/locales/en.json';
import { flush, pendingCount, setQueueAccount, __resetForTests } from '@/lib/offline/queue';
import { act, allText, findAll, renderScreen } from './helpers';

const mockWorkout = {
  id: 't1',
  user_id: 'u1',
  name: 'Legs A',
  estimated_duration_minutes: 45,
  created_at: '2026-11-01T00:00:00Z',
  updated_at: '2026-11-01T00:00:00Z',
  exercises: [],
};
const mockRestingWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(
  (day_name, day_of_week) => ({ day_of_week, day_name, is_rest_day: true, template_id: null, template: null }),
);
const mockSetScheduleDay = jest.fn();
jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return {
    ...actual,
    api: {
      gym: {
        getSchedule: () => Promise.resolve(mockRestingWeek),
        getTemplates: () => Promise.resolve([mockWorkout]),
        setScheduleDay: (...args: unknown[]) => mockSetScheduleDay(...args),
      },
    },
  };
});
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });
const press = (tree: ReturnType<typeof renderScreen>, label: string) =>
  act(async () => {
    (findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onPress === 'function')[0].props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });
const toast = () => useToastStore.getState().current?.message;

/** Tuesday set to "Legs A" on a freshly read week. */
async function chooseTuesday() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ScheduleScreen />
    </SafeAreaProvider>,
  );
  await settle();
  await press(tree, 'Tuesday, rest day');
  await press(tree, 'Legs A');
  await settle();
  return tree;
}

beforeEach(async () => {
  await __resetForTests();
  await setQueueAccount('user-a');
  mockSetScheduleDay.mockReset();
  useToastStore.getState().dismiss();
});

test('a day chosen with no connection is kept, queued, and sent once it is back', async () => {
  mockSetScheduleDay.mockRejectedValueOnce(new TypeError('Network request failed'));
  const tree = await chooseTuesday();

  expect(toast()).toBe(en.labelScan.savedOffline);
  expect(allText(tree)).toContain('Legs A');
  expect(pendingCount()).toBe(1);

  mockSetScheduleDay.mockResolvedValue(mockRestingWeek);
  await act(async () => {
    await flush();
  });
  expect(mockSetScheduleDay).toHaveBeenLastCalledWith(2, 't1');
  expect(pendingCount()).toBe(0);
});

test('a day the server refuses goes back and says so, with nothing queued', async () => {
  mockSetScheduleDay.mockRejectedValueOnce(new ApiError(422, 'template not found'));
  const tree = await chooseTuesday();

  expect(toast()).toBe(en.gymSchedule.saveFailed);
  expect(findAll(tree, (p) => p.accessibilityLabel === 'Tuesday, rest day').length).toBeGreaterThan(0);
  expect(pendingCount()).toBe(0);
});

test('a save queued after the user signed out shows no toast', async () => {
  let fail: (e: Error) => void = () => undefined;
  mockSetScheduleDay.mockReturnValueOnce(new Promise((_, reject) => (fail = reject)));
  await chooseTuesday();

  await act(() => setQueueAccount(null));
  await act(async () => fail(new TypeError('Network request failed')));
  await settle();

  expect(toast()).toBeUndefined();
});

test("a refusal of an earlier choice keeps the day's newer choice on screen", async () => {
  let refuseFirst: (e: Error) => void = () => undefined;
  mockSetScheduleDay.mockReturnValueOnce(new Promise((_, reject) => (refuseFirst = reject)));
  mockSetScheduleDay.mockResolvedValueOnce(mockRestingWeek);
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ScheduleScreen />
    </SafeAreaProvider>,
  );
  await settle();
  await press(tree, 'Tuesday, rest day');
  await press(tree, 'Rest day');
  await press(tree, 'Tuesday, rest day');
  await press(tree, 'Legs A');

  await act(async () => refuseFirst(new ApiError(422, 'template not found')));
  await settle();

  expect(findAll(tree, (p) => p.accessibilityLabel === 'Tuesday, Legs A').length).toBeGreaterThan(0);
  expect(toast()).not.toBe(en.gymSchedule.saveFailed);
});
