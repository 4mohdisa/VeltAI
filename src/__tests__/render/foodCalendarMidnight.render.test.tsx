/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide", "customExportConditions": ["require", "react-native"]}
 */
// PHASE4_ROWS.md row 31: the food calendar left open past midnight moves to the new day. A
// past day selected, and a month paged to, stay. Mounts the real sheet, store and API client
// with a fake clock and timers, in Adelaide; fetch and AppState are mocked.
import { AppState } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodCalendarScreen from '@/app/food/calendar';
import { fromIso } from '@/lib/date/localDate';
import { useFoodStore } from '@/lib/data/foodStore';
import { formatMonthYear, formatWeekdayDate } from '@/lib/formatting';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen, tapHost } from './helpers';

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));

const DAY = '2026-11-30';
const NEXT = '2026-12-01';
const PAST = '2026-11-27';
const PAST_MONTH = '2026-10-31';
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

let loggedDays: string[];
let reads: number;
let tree: ReturnType<typeof renderScreen>;

const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
const toMidnight = () => pass(10 * 60_000);
const selectedDay = () => useFoodStore.getState().selectedDate;
const month = () =>
  [PAST_MONTH, DAY, NEXT].filter((d) => findAll(tree, (p) => p.children === formatMonthYear(fromIso(d))).length > 0);
/** A day's cell on the grid, logged or not. */
const cell = (date: string, logged = false) => {
  const when = formatWeekdayDate(fromIso(date));
  const label = logged ? en.calendar.dayLogged.replace('{{date}}', when) : when;
  return findAll(tree, (p) => p.accessibilityLabel === label && p.accessibilityState !== undefined)[0]?.props.accessibilityState;
};

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 23, 50) });
  jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: () => undefined });
  useFoodStore.getState().reset();
  loggedDays = [DAY];
  reads = 0;
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async () => {
    reads += 1;
    return { ok: true, status: 200, json: async () => ({ data: loggedDays, error: null }) };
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
      <FoodCalendarScreen />
    </SafeAreaProvider>,
  );
  await pass(10);
}

test('today selected: after midnight the new day is selected, on its own month, and the dots are read again', async () => {
  await open();
  expect([month(), reads]).toEqual([[DAY], 1]);
  expect(cell(DAY, true)).toEqual({ selected: true, disabled: false });

  loggedDays = [DAY, NEXT];
  await toMidnight();
  expect([selectedDay(), month(), reads]).toEqual([NEXT, [NEXT], 2]);
  expect(cell(NEXT, true)).toEqual({ selected: true, disabled: false });

  tapHost(tree, en.calendar.jumpToToday);
  expect(selectedDay()).toBe(NEXT);
});

test('a past day selected stays after midnight, and today can be jumped to', async () => {
  await open(PAST);
  await toMidnight();
  expect([selectedDay(), month()]).toEqual([PAST, [DAY]]);
  expect(cell(PAST)).toEqual({ selected: true, disabled: false });

  tapHost(tree, en.calendar.nextMonth);
  expect(month()).toEqual([NEXT]);
  expect(cell(NEXT)).toEqual({ selected: false, disabled: false });
  tapHost(tree, en.calendar.jumpToToday);
  expect(selectedDay()).toBe(NEXT);
});

test('a month paged to stays when midnight starts a new month, and pages forward to it', async () => {
  await open();
  tapHost(tree, en.calendar.previousMonth);
  expect(month()).toEqual([PAST_MONTH]);

  await toMidnight();
  expect([selectedDay(), month()]).toEqual([NEXT, [PAST_MONTH]]);
  tapHost(tree, en.calendar.nextMonth);
  tapHost(tree, en.calendar.nextMonth);
  expect(month()).toEqual([NEXT]);
  tapHost(tree, en.calendar.nextMonth);
  expect(month()).toEqual([NEXT]);
});

test('paged away and back to the selected month: it follows the new day as if never paged', async () => {
  await open();
  tapHost(tree, en.calendar.previousMonth);
  tapHost(tree, en.calendar.nextMonth);
  await toMidnight();
  expect(month()).toEqual([NEXT]);
});
