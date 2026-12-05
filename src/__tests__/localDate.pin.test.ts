// Row 31, round 1598: the local calendar day as the app builds it in four places (isoDate,
// todayISO, the food store's today and the morning brief's date), pinned at fixed instants in
// Australia/Adelaide: midday, 23:59 and 00:01, both DST change days and a leap day.
import { api } from '@/lib/api';
import { isoDate } from '@/lib/data/foodDays';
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
