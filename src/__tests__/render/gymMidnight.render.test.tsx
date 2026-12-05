/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide", "customExportConditions": ["require", "react-native"]}
 */
// PHASE4_ROWS.md row 31: the Gym tab left open past midnight reads and shows the new day.
// A past day chosen on the Food tab, and a past month paged to here, stay. Mounts the real
// screen, stores and API client with a fake clock and timers, in Adelaide; fetch and
// AppState are mocked.
import { AppState } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GymLogScreen from '@/app/(tabs)/gym';
import { fromIso } from '@/lib/date/localDate';
import { useFoodStore } from '@/lib/data/foodStore';
import { monthTitle } from '@/lib/data/gymRange';
import { useGymStore } from '@/lib/data/gymStore';
import { formatWeekdayDate } from '@/lib/formatting';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen, tapHost } from './helpers';

jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonList: () => null }));

const DAY = '2026-11-30';
const NEXT = '2026-12-01';
const PAST = '2026-11-27';
const PAST_MONTH = '2026-10-31';
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const SESSION = { id: 's1', user_id: 'u1', date: DAY, name: 'Push day', notes: null, duration_minutes: 42, created_at: DAY };
const STREAK = { current_streak: 11, longest_streak: 11, total_days: 11, last_gym_date: DAY, freeze_used: false, last_freeze_date: null };
const REST_DAY = { day_of_week: 2, day_name: 'Tuesday', is_rest_day: true, template: null, exercises: [], already_checked_in: false, session_id: null };
const LOGGED_DAY = { ...REST_DAY, already_checked_in: true, session_id: SESSION.id };

let reads: string[];
let tree: ReturnType<typeof renderScreen>;

function answer(url: string): unknown {
  const { pathname, searchParams } = new URL(url);
  if (pathname === '/api/gym/streak') return STREAK;
  if (pathname === '/api/gym/today') return new Date().getDate() === fromIso(DAY).getDate() ? LOGGED_DAY : REST_DAY;
  if (pathname === '/api/gym/sessions') {
    const from = searchParams.get('from') ?? DAY;
    const to = searchParams.get('to') ?? DAY;
    return SESSION.date >= from && SESSION.date <= to ? [SESSION] : [];
  }
  return [];
}
const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
async function toMidnight() {
  reads = [];
  await pass(10 * 60_000);
  await pass(1000);
}
const has = (text: string) => findAll(tree, (p) => [p.children].flat().join('') === text).length > 0;
const selectedDay = () => useFoodStore.getState().selectedDate;
const screen = () => ({
  date: [DAY, NEXT].filter((d) => has(formatWeekdayDate(fromIso(d)))),
  month: [PAST_MONTH, DAY, NEXT].filter((d) => has(monthTitle(d, DAY))),
  todayCell: [DAY, NEXT].filter(
    (d) => findAll(tree, (p) => p.testID === `gym-day-${d}` && String(p.accessibilityLabel).endsWith(en.gymCalendar.todaySuffix)).length > 0,
  ),
  todayCard: [en.gym.nothingScheduledSub, en.gymLog.freestyleTitle].filter(has),
  canLog: findAll(tree, (p) => p.logged === false && p.disabled === false).length > 0,
});

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 23, 50) });
  jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: () => undefined });
  useFoodStore.getState().reset();
  useGymStore.getState().reset();
  reads = [];
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async (url: string) => {
    const { pathname, search } = new URL(url);
    reads.push(`${pathname}${search}`);
    return { ok: true, status: 200, json: async () => ({ data: answer(url), error: null }) };
  });
});
afterEach(() => {
  act(() => tree.unmount());
  jest.restoreAllMocks();
  jest.useRealTimers();
});

async function open(date = DAY) {
  act(() => useFoodStore.getState().setSelectedDate(date));
  tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GymLogScreen />
    </SafeAreaProvider>,
  );
  await pass(1000);
}

const NEW_DAY = { date: [NEXT], month: [NEXT], todayCell: [NEXT], todayCard: [en.gym.nothingScheduledSub], canLog: true };

test('after midnight the tab shows the new day and month, from new reads', async () => {
  await open();
  expect(screen()).toEqual({ date: [DAY], month: [DAY], todayCell: [DAY], todayCard: [en.gymLog.freestyleTitle], canLog: false });

  await toMidnight();
  expect(selectedDay()).toBe(NEXT);
  expect(screen()).toEqual(NEW_DAY);
  expect(reads).toContain('/api/gym/streak');
  expect(reads).toContain('/api/gym/today');
  expect(reads).toContain(`/api/gym/sessions?from=${NEXT}&to=${NEXT}`);
});

test('a past day chosen on the Food tab stays chosen, and the tab moves to the new day', async () => {
  await open(PAST);
  await toMidnight();
  expect(selectedDay()).toBe(PAST);
  expect(screen()).toEqual(NEW_DAY);
});

test('a past month paged to stays on screen when midnight starts a new month, and pages forward to it', async () => {
  await open();
  tapHost(tree, en.calendar.previousMonth);
  await pass(1000);
  expect(screen().month).toEqual([PAST_MONTH]);

  await toMidnight();
  expect(screen()).toMatchObject({ date: [NEXT], month: [PAST_MONTH] });
  tapHost(tree, en.calendar.nextMonth);
  expect(screen().month).toEqual([DAY]);
  tapHost(tree, en.calendar.nextMonth);
  tapHost(tree, en.calendar.nextMonth);
  await pass(1000);
  expect(screen().month).toEqual([NEXT]);
});
