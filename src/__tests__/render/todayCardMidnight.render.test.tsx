/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide", "customExportConditions": ["require", "react-native"]}
 */
// PHASE4_ROWS.md row 31: the Today card's logged state, left open past midnight, reads the
// energy and the sessions up to the new day, and shows them once they land. Mounts the real
// card, hooks and API client with a fake clock and timers, in Adelaide; fetch and AppState
// are mocked.
import { AppState } from 'react-native';

import { TodayCard } from '@/components/gym/TodayCard';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));

const DAY = '2026-12-01';
const NEXT = '2026-12-02';
const TODAY = {
  day_of_week: 2,
  day_name: 'Tuesday',
  is_rest_day: false,
  template: null,
  exercises: [],
  already_checked_in: true,
  session_id: 's1',
};
/** What each day's reads answer. */
const BURNED: Record<string, number> = { [DAY]: 210, [NEXT]: 180 };
const energyDay = (date: string) => ({
  date,
  calories_in: 1500,
  calories_out_bmr: 1600,
  calories_out_exercise: BURNED[date],
  calories_out_total: 1600 + BURNED[date],
  net_balance: -100 - BURNED[date],
  target: 2000,
  variance: -500,
  status: 'deficit',
});
const MINUTES: Record<string, number> = { [DAY]: 42, [NEXT]: 55 };
const session = (to: string) => ({
  id: 's1',
  user_id: 'u1',
  date: DAY,
  name: 'Push day',
  notes: null,
  duration_minutes: MINUTES[to],
  created_at: DAY,
  exercises: [{ id: 'e1', session_id: 's1', name: 'Bench press', sets: 3, reps: 8, weight: 60, weight_unit: 'kg', rest_seconds: null, notes: null }],
});

let reads: string[];
let hold: Promise<void> | null;
let tree: ReturnType<typeof renderScreen>;

function answer(url: string): unknown {
  const { pathname, searchParams } = new URL(url);
  if (pathname === '/api/gym/today') return TODAY;
  if (pathname === '/api/energy-balance') return energyDay(searchParams.get('date') ?? '');
  return [session(searchParams.get('to') ?? '')];
}
const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
const has = (text: string) => findAll(tree, (p) => p.children === text).length > 0;
const shown = () => [DAY, NEXT].filter(
  (d) => has(en.gym.loggedTodayBurned.replace('{{energy}}', `${BURNED[d]} kcal`)) && has(en.gym.loggedMinutes.replace('{{minutes}}', String(MINUTES[d]))),
);
const dayReads = () => reads.filter((r) => r !== '/api/gym/today').sort();

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 1, 23, 59) });
  jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: () => undefined });
  reads = [];
  hold = null;
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async (url: string) => {
    const { pathname, search } = new URL(url);
    reads.push(`${pathname}${search}`);
    await hold;
    return { ok: true, status: 200, json: async () => ({ data: answer(url), error: null }) };
  });
});
afterEach(() => {
  act(() => tree.unmount());
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('after midnight both reads ask for the new day, and its figures show once they land', async () => {
  tree = renderScreen(<TodayCard />);
  await pass(1000);
  expect(dayReads()).toEqual([`/api/energy-balance?date=${DAY}`, `/api/gym/sessions?from=2026-11-30&to=${DAY}`]);
  expect(shown()).toEqual([DAY]);

  reads = [];
  let land: () => void = () => undefined;
  hold = new Promise((resolve) => {
    land = resolve;
  });
  await pass(59_000);
  expect(dayReads()).toEqual([`/api/energy-balance?date=${NEXT}`, `/api/gym/sessions?from=${DAY}&to=${NEXT}`]);
  expect(shown()).toEqual([DAY]);

  land();
  await pass(60_000);
  expect(new Date()).toEqual(new Date(2026, 11, 2, 0, 1));
  expect(shown()).toEqual([NEXT]);
  expect(dayReads()).toHaveLength(2);
});
