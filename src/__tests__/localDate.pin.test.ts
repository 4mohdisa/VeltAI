// Row 31, round 1598: the local calendar day as the app builds it in four places (isoDate,
// todayISO, the food store's today and the morning brief's date), pinned at fixed instants in
// Australia/Adelaide: midday, 23:59 and 00:01, both DST change days and a leap day. Round 1608
// adds addDays and fromIso, which moved beside isoDate in src/lib/date/localDate.ts.
import { api } from '@/lib/api';
import { addDays, fromIso, isoDate } from '@/lib/date/localDate';
import { useFoodStore } from '@/lib/data/foodStore';
import { todayISO } from '@/lib/data/mappers';
import { LOCAL_DAY_CASES, runZone, setClock } from './helpers/localDateCases';

const brief = () => ({ ok: true, status: 200, json: async () => ({ data: { brief: 'Eat more protein today.' }, error: null }) });

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('runs in Australia/Adelaide', () => {
  expect(runZone()).toBe('Australia/Adelaide');
});

describe.each(LOCAL_DAY_CASES)('$name ($at)', ({ at, day }) => {
  it('isoDate gives the local day', () => {
    expect(isoDate(new Date(at))).toBe(day);
  });

  it('todayISO gives the local day', () => {
    setClock(at);
    expect(todayISO()).toBe(day);
  });

  it("the food store's today is the local day", () => {
    setClock(at);
    useFoodStore.getState().reset();
    expect(useFoodStore.getState()).toMatchObject({ selectedDate: day, selectedOn: day });
  });

  it('the morning brief is filed under the local day', async () => {
    setClock(at);
    (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(() => Promise.resolve(brief()));
    expect(await api.ai.getMorningBrief()).toMatchObject({ id: `brief-${day}`, brief_date: day });
  });
});

describe('addDays steps local calendar days', () => {
  test.each([
    ['across a month end', '2026-01-31', 1, '2026-02-01'],
    ['back across a month end', '2026-03-01', -1, '2026-02-28'],
    ['across a year end', '2026-12-31', 1, '2027-01-01'],
    ['onto the leap day', '2028-02-28', 1, '2028-02-29'],
    ['off the leap day', '2028-02-29', 1, '2028-03-01'],
    ['back over the leap day', '2028-03-01', -2, '2028-02-28'],
    ['onto the DST start day (4 Oct 2026, 23 hours)', '2026-10-03', 1, '2026-10-04'],
    ['off the DST start day', '2026-10-04', 1, '2026-10-05'],
    ['onto the DST end day (5 Apr 2026, 25 hours)', '2026-04-04', 1, '2026-04-05'],
    ['off the DST end day', '2026-04-05', 1, '2026-04-06'],
    ['a week across the DST start', '2026-09-30', 7, '2026-10-07'],
    ['a week back across the DST end', '2026-04-08', -7, '2026-04-01'],
  ])('%s: %s + %d is %s', (_case, iso, delta, expected) => {
    expect(addDays(iso, delta)).toBe(expected);
  });
});

describe.each(LOCAL_DAY_CASES)('fromIso and isoDate round trip $day', ({ day }) => {
  it('parses to local midnight on that day and formats back to it', () => {
    const parsed = fromIso(day);
    expect({ back: isoDate(parsed), hour: parsed.getHours(), minute: parsed.getMinutes() }).toEqual({ back: day, hour: 0, minute: 0 });
  });
});
