// Row 31, round 1603: a saved meal's "Last logged today / yesterday / N days ago" counts
// local calendar days in Australia/Adelaide, not 24 hour spans and not UTC days. Pinned at
// 00:01 and 23:59 local, on the DST start day (4 Oct 2026, 23 hours), the DST end day
// (5 Apr 2026, 25 hours) and across the leap day. Same mocks as savedMealsList.render.test.tsx.
import { useToastStore } from '@/components/display/toastStore';
import { SavedMealsList } from '@/components/food/SavedMealsList';
import { api, type SavedMeal } from '@/lib/api';
import en from '@/lib/i18n/locales/en.json';
import { runZone, setClock } from '../helpers/localDateCases';
import { act, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: (cb: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(cb, [cb]),
}));

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return {
    ...actual,
    api: { ...actual.api, savedMeals: { list: jest.fn(), log: jest.fn() }, foodLogs: { list: jest.fn() } },
  };
});

const BOWL: SavedMeal = {
  id: 'meal-1',
  user_id: 'user-1',
  name: 'Bowl',
  meal_type: 'breakfast',
  total_calories: 420,
  total_protein: 28,
  total_carbs: 45,
  total_fat: 12,
  total_fibre: 6,
  items: [],
  logged_count: 2,
  last_logged: null,
  auto_generated: false,
  created_at: '2026-01-01T00:00:00Z',
};

const TODAY = en.savedMeals.lastLoggedToday;
const YESTERDAY = en.savedMeals.lastLoggedYesterday;
const daysAgo = (n: number) => en.savedMeals.lastLoggedDaysAgo_other.replace('{{count}}', String(n));

beforeEach(() => {
  jest.mocked(api.savedMeals.list).mockReset();
  useToastStore.getState().dismiss();
});

afterEach(() => {
  unmountAll();
  jest.useRealTimers();
});

/** The meal's last logged line, with the clock at `now` and the meal last logged at `lastLogged`.
 *  Each Text layer carries the same children, so the lines found are de-duplicated. */
async function labelAt(now: string, lastLogged: string): Promise<string[]> {
  setClock(now);
  jest.mocked(api.savedMeals.list).mockResolvedValue([{ ...BOWL, last_logged: lastLogged }]);
  const tree = renderScreen(<SavedMealsList />);
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  const lines = [TODAY, YESTERDAY, daysAgo(2), daysAgo(3)];
  return [...new Set(findAll(tree, (p) => lines.includes(p.children as string)).map((n) => n.props.children as string))];
}

test('runs in Australia/Adelaide', () => {
  expect(runZone()).toBe('Australia/Adelaide');
});

// [case, now (local time), last logged (local time), now as UTC, last logged as UTC, label]
test.each([
  ['two minutes apart across local midnight', 'Tue 16 Jun 00:01', 'Mon 15 Jun 23:59', '2026-06-15T14:31:00.000Z', '2026-06-15T14:29:00.000Z', YESTERDAY],
  ['the same local day, 00:01 to 23:59', 'Mon 15 Jun 23:59', 'Mon 15 Jun 00:01', '2026-06-15T14:29:00.000Z', '2026-06-14T14:31:00.000Z', TODAY],
  ['DST start: 00:01 after 23:59 the night before', 'Sun 4 Oct 00:01 ACST', 'Sat 3 Oct 23:59 ACST', '2026-10-03T14:31:00.000Z', '2026-10-03T14:29:00.000Z', YESTERDAY],
  ['DST start: 23 hours apart is still yesterday', 'Sun 4 Oct 23:59 ACDT', 'Sat 3 Oct 23:59 ACST', '2026-10-04T13:29:00.000Z', '2026-10-03T14:29:00.000Z', YESTERDAY],
  ['DST start: two local days back', 'Sun 4 Oct 23:59 ACDT', 'Fri 2 Oct 00:01 ACST', '2026-10-04T13:29:00.000Z', '2026-10-01T14:31:00.000Z', daysAgo(2)],
  ['DST end: 25 hours apart within one day is today', 'Sun 5 Apr 23:59 ACST', 'Sun 5 Apr 00:01 ACDT', '2026-04-05T14:29:00.000Z', '2026-04-04T13:31:00.000Z', TODAY],
  ['DST end: 00:01 after 23:59 the night before', 'Sun 5 Apr 00:01 ACDT', 'Sat 4 Apr 23:59 ACDT', '2026-04-04T13:31:00.000Z', '2026-04-04T13:29:00.000Z', YESTERDAY],
  ['DST end: three local days back', 'Sun 5 Apr 23:59 ACST', 'Thu 2 Apr 23:59 ACDT', '2026-04-05T14:29:00.000Z', '2026-04-02T13:29:00.000Z', daysAgo(3)],
  ['leap day: 1 Mar 00:01 after 29 Feb 23:59', 'Wed 1 Mar 2028 00:01', 'Tue 29 Feb 2028 23:59', '2028-02-29T13:31:00.000Z', '2028-02-29T13:29:00.000Z', YESTERDAY],
  ['leap day: 1 Mar back to 28 Feb is two days', 'Wed 1 Mar 2028 00:01', 'Mon 28 Feb 2028 00:01', '2028-02-29T13:31:00.000Z', '2028-02-27T13:31:00.000Z', daysAgo(2)],
])('%s (%s, last logged %s)', async (_case, _nowLocal, _lastLocal, now, lastLogged, label) => {
  expect(await labelAt(now, lastLogged)).toEqual([label]);
});
