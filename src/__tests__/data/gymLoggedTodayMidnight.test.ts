// The "logged today" flag belongs to the local day it was set for: the app left
// open past midnight counts the new day's first workout as a first one.
// fetch is mocked; secure-store is the in-memory jest mock (moduleNameMapper).
import { useGymStore, currentStreak } from '@/lib/data/gymStore';
import { hydrateGym } from '@/lib/data/hooks';
import { logGymSession } from '@/lib/data/mutations';
import { __resetForTests } from '@/lib/offline/queue';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const YESTERDAY = '2026-11-30';
const TODAY = '2026-12-01';
const BEFORE_MIDNIGHT = new Date(2026, 10, 30, 23, 50);
const AFTER_MIDNIGHT = new Date(2026, 11, 1, 0, 10);

const settle = () => jest.advanceTimersByTimeAsync(0);
const gym = () => useGymStore.getState();
const loggedToday = () => currentStreak(gym().streak).gymLoggedToday;

type Reply = (url: string) => unknown;
let rowCount = 0;
/** Unless told otherwise, every POST answers with a row id of its own. */
function online(reply: Reply = () => ({ id: `row-${++rowCount}` })) {
  const fetchMock = jest.fn(async (url: string, _init?: RequestInit) => ({
    ok: true,
    status: 200,
    json: async () => ({ data: reply(url), error: null }),
  }));
  (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
  return fetchMock;
}
const createdDates = (fetchMock: ReturnType<typeof online>) =>
  fetchMock.mock.calls
    .filter(([url, init]) => url.endsWith('/api/gym/sessions') && init?.method === 'POST')
    .map(([, init]) => JSON.parse(String(init?.body)).date);

const saveWorkout = async (durationMin: number) => {
  logGymSession({ durationMin }, { name: 'Push', exercises: [], completionRate: 1 });
  await settle();
};

beforeEach(async () => {
  jest.useFakeTimers({ now: BEFORE_MIDNIGHT });
  await __resetForTests();
  gym().reset();
});
afterEach(() => jest.useRealTimers());

test('logged at 23:50, saved at 00:10: the new day counts as a first workout, once', async () => {
  const fetchMock = online();
  const before = gym().streak;
  await saveWorkout(30);
  jest.setSystemTime(AFTER_MIDNIGHT);
  await saveWorkout(50);

  expect(gym().streak).toMatchObject({ current: before.current + 2, totalGymDays: before.totalGymDays + 2 });
  expect(gym().loggedDays).toEqual([
    { date: YESTERDAY, minutes: 30 },
    { date: TODAY, minutes: 50 },
  ]);
  expect(loggedToday()).toBe(true);
  expect(createdDates(fetchMock)).toEqual([YESTERDAY, TODAY]);
});

test('a second save on the new day is still a second workout', async () => {
  online();
  await saveWorkout(30);
  jest.setSystemTime(AFTER_MIDNIGHT);
  await saveWorkout(50);
  const { streak, loggedDays } = gym();
  await saveWorkout(20);

  expect(gym().streak).toEqual(streak);
  expect(gym().loggedDays).toEqual(loggedDays);
  expect(gym().sessions.filter((s) => s.date === 'Today').map((s) => s.durationMin)).toEqual([20, 50]);
});

test('a one-tap log works again after midnight', async () => {
  const fetchMock = online();
  await saveWorkout(30);
  logGymSession();
  jest.setSystemTime(AFTER_MIDNIGHT);
  expect(loggedToday()).toBe(false);
  logGymSession();
  await settle();

  expect(createdDates(fetchMock)).toEqual([YESTERDAY, TODAY]);
});

test("the server's answer read before midnight also expires at midnight", async () => {
  online((url) =>
    url.includes('/api/gym/streak')
      ? { current_streak: 4, longest_streak: 9, last_gym_date: YESTERDAY, freeze_used: false, last_freeze_date: null, total_days: 12 }
      : [],
  );
  await hydrateGym();
  expect(loggedToday()).toBe(true);

  jest.setSystemTime(AFTER_MIDNIGHT);
  expect(loggedToday()).toBe(false);
  await saveWorkout(50);
  expect(gym().streak).toMatchObject({ current: 5, totalGymDays: 13 });
});
