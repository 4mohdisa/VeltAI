// Row 31, round 1606: the food store's setSelectedDate refuses a day after today, so no path
// can select a future day (and page the Food calendar into a month that has not happened).
// Today and earlier days are taken as before, and a string that is not a YYYY-MM-DD day keeps
// the old behaviour. The clock is fixed at 00:01 local in Australia/Adelaide, when the UTC
// date is still yesterday, so "today" must be the local day.
import { useFoodStore } from '@/lib/data/foodStore';
import { runZone, setClock } from './helpers/localDateCases';

/** 00:01 on Sun 6 Dec 2026, Adelaide (ACDT, +10:30). */
const AT = '2026-12-05T13:31:00.000Z';
const TODAY = '2026-12-06';
const EARLIER = '2026-11-20';

beforeEach(() => {
  setClock(AT);
  useFoodStore.getState().reset();
  useFoodStore.getState().setSelectedDate(EARLIER);
});

afterEach(() => jest.useRealTimers());

test('runs in Australia/Adelaide', () => {
  expect(runZone()).toBe('Australia/Adelaide');
});

test.each([
  ['today', TODAY, TODAY],
  ['yesterday', '2026-12-05', '2026-12-05'],
  ['tomorrow, which is refused', '2026-12-07', EARLIER],
  ['a day a year ahead, which is refused', '2027-12-06', EARLIER],
  ['the first day of next month, which is refused', '2027-01-01', EARLIER],
  ['a string that is not a day, as before', 'not-a-day', 'not-a-day'],
])('selecting %s (%s) leaves %s selected', (_case, date, selected) => {
  useFoodStore.getState().setSelectedDate(date);
  expect(useFoodStore.getState().selectedDate).toBe(selected);
});
