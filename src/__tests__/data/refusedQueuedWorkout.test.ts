// A queued gym workout the server refuses on replay leaves the store at once: its
// row, its calendar day and the "logged today" flag, unless another workout holds
// the day. Real store and queue, fixed clock; fetch is mocked, secure-store is the
// in-memory jest mock.
import { useToastStore } from '@/components/display/toastStore';
import { currentStreak, useGymStore } from '@/lib/data/gymStore';
import { hydrateGym } from '@/lib/data/hooks';
import { applyFreeze, logGymSession } from '@/lib/data/mutations';
import { __resetForTests, __resetMemoryForTests, flush, pendingCount } from '@/lib/offline/queue';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const YESTERDAY = '2026-11-29';
const TODAY = '2026-11-30';

type Reply = Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;
const ok = (data: unknown): Reply => Promise.resolve({ ok: true, status: 200, json: async () => ({ data, error: null }) });
const failed = (status: number) => (): Reply =>
  Promise.resolve({ ok: false, status, json: async () => ({ data: null, error: 'Refused' }) });
const refused = failed(400);
const offline = (): Reply => Promise.reject(new TypeError('Network request failed'));

const YESTERDAY_ROW = {
  id: 'sess-0',
  user_id: 'u1',
  date: YESTERDAY,
  name: null,
  notes: null,
  duration_minutes: 40,
  created_at: `${YESTERDAY}T08:00:00Z`,
};
const STREAK_ROW = {
  current_streak: 9,
  longest_streak: 9,
  last_gym_date: YESTERDAY,
  freeze_used: false,
  last_freeze_date: null,
  total_days: 12,
};
// The streak as the server has it: nothing logged today.
const SERVER_STREAK = { current: 9, longest: 9, totalGymDays: 12, lastGymDate: YESTERDAY, gymLoggedToday: false };
const COUNTED_STREAK = { current: 10, longest: 10, totalGymDays: 13, lastGymDate: TODAY, gymLoggedToday: true };

const server = { create: offline as (minutes?: number) => Reply, step: () => ok({ id: 'step' }), streak: () => ok(STREAK_ROW) };

const settle = () => jest.advanceTimersByTimeAsync(0);
const gym = () => useGymStore.getState();
const loggedToday = () => currentStreak(gym().streak).gymLoggedToday;
const minutes = () => gym().sessions.map((s) => s.durationMin);

const saveWorkout = async (durationMin = 30) => {
  logGymSession({ durationMin }, { name: 'Push', exercises: [{ name: 'Squat' }], completionRate: 1 });
  await settle();
};
const restart = () => {
  __resetMemoryForTests();
  gym().reset();
};

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 9, 0) });
  await __resetForTests();
  gym().reset();
  Object.assign(server, { create: offline, step: () => ok({ id: 'step' }), streak: () => ok(STREAK_ROW) });
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string, init?: RequestInit) => {
    if (url.includes('/api/gym/streak')) return url.endsWith('/freeze') ? ok(null) : server.streak();
    if (init?.method !== 'POST') return ok([YESTERDAY_ROW]);
    if (!url.endsWith('/api/gym/sessions')) return server.step();
    return server.create((JSON.parse(String(init.body)) as { duration_minutes?: number }).duration_minutes);
  });
  await hydrateGym();
});
afterEach(() => jest.useRealTimers());

test('refused: the row, the calendar day, the flag and the counted streak go at once', async () => {
  await saveWorkout();
  expect(gym().streak).toMatchObject(COUNTED_STREAK);
  server.create = refused;
  await flush();

  expect(pendingCount()).toBe(0);
  expect(minutes()).toEqual([40]);
  expect(gym().loggedDays).toEqual([]);
  expect(gym().streak).toMatchObject(SERVER_STREAK);
});

test.each([
  [1, "A queued change couldn't sync and was discarded."],
  [2, "2 queued changes couldn't sync and were discarded."],
])('%i refused on replay: one toast says so', async (count, message) => {
  for (let i = 0; i < count; i++) await saveWorkout();
  server.create = refused;
  await flush();
  expect(useToastStore.getState().current).toMatchObject({ message, tone: 'error' });
});

test('refused after a restart: the rebuilt row, day and flag go at once', async () => {
  await saveWorkout();
  restart();
  await hydrateGym();
  expect(gym().loggedDays).toEqual([{ date: TODAY, minutes: 30 }]);
  server.create = refused;
  await flush();

  expect(minutes()).toEqual([40]);
  expect(gym().loggedDays).toEqual([]);
  expect(gym().streak).toMatchObject(SERVER_STREAK);
});

test('refused, with another workout still queued today: only its own row goes', async () => {
  await saveWorkout(30);
  await saveWorkout(50);
  server.create = (m) => (m === 30 ? refused() : offline());
  await flush();

  expect(pendingCount()).toBe(1);
  expect(minutes()).toEqual([50, 40]);
  expect(gym().loggedDays).toEqual([{ date: TODAY, minutes: 50 }]);
  expect(gym().streak).toMatchObject(COUNTED_STREAK);

  server.create = refused;
  await flush();
  expect(minutes()).toEqual([40]);
  expect(gym().loggedDays).toEqual([]);
  expect(gym().streak).toMatchObject(SERVER_STREAK);
});

test('refused, with another workout already saved today: today stays logged', async () => {
  server.create = () => ok({ id: 'sess-1' });
  await saveWorkout(30);
  server.create = offline;
  await saveWorkout(50);
  server.create = refused;
  await flush();

  expect(gym().sessions.map((s) => s.id)).toEqual(['sess-1', 'sess-0']);
  expect(gym().loggedDays).toEqual([{ date: TODAY, minutes: 30 }]);
  expect(gym().streak).toMatchObject(COUNTED_STREAK);
});

test('refused, with today logged on the server by another device: the flag and counts stay the server’s', async () => {
  await saveWorkout();
  server.streak = () => ok({ ...STREAK_ROW, current_streak: 10, longest_streak: 10, last_gym_date: TODAY, total_days: 13 });
  await hydrateGym();
  server.create = refused;
  await flush();
  expect(minutes()).toEqual([40]);
  expect(gym().streak).toMatchObject(COUNTED_STREAK);
});

test('a replay that is still offline, or signed out, takes nothing back; the refusal after it does', async () => {
  await saveWorkout();
  for (const create of [offline, failed(503), failed(401)]) {
    server.create = create;
    const replay = flush();
    await jest.advanceTimersByTimeAsync(60_000);
    await replay;
    expect(pendingCount()).toBe(1);
    expect(minutes()).toEqual([30, 40]);
    expect(gym().loggedDays).toEqual([{ date: TODAY, minutes: 30 }]);
    expect(loggedToday()).toBe(true);
  }

  server.create = refused;
  await flush();
  expect(minutes()).toEqual([40]);
  expect(gym().streak).toMatchObject(SERVER_STREAK);
});

test('restarted offline and refused before any refresh: the flag goes and no streak is made up', async () => {
  await saveWorkout();
  restart();
  server.streak = offline;
  const refresh = expect(hydrateGym()).rejects.toThrow();
  await jest.advanceTimersByTimeAsync(60_000);
  await refresh;
  expect(loggedToday()).toBe(true);

  server.create = refused;
  await flush();
  expect(gym().sessions).toEqual([]);
  expect(gym().loggedDays).toEqual([]);
  expect(gym().streak).toMatchObject({ current: 0, longest: 0, totalGymDays: 0, gymLoggedToday: false });
});

test('a refresh on its way when the refusal comes does not bring the workout back', async () => {
  await saveWorkout();
  let answer: () => void = () => undefined;
  server.streak = () => new Promise((resolve) => (answer = () => resolve(ok(STREAK_ROW))));
  const refresh = hydrateGym();
  await settle();
  server.create = refused;
  await flush();
  answer();
  await refresh;
  expect(minutes()).toEqual([40]);
  expect(gym().streak).toMatchObject(SERVER_STREAK);
});

test('queued yesterday and refused today: yesterday is taken back and today can be logged', async () => {
  await saveWorkout(30);
  jest.setSystemTime(new Date(2026, 11, 1, 9, 0));
  server.create = refused;
  await flush();
  expect(gym().loggedDays).toEqual([]);
  expect(gym().streak).toMatchObject(SERVER_STREAK);

  server.create = () => ok({ id: 'sess-2' });
  await saveWorkout(50);
  expect(gym().streak).toMatchObject({ current: 10, totalGymDays: 13, lastGymDate: '2026-12-01' });
});

test('logging again after a refusal counts the day once, and a freeze spent meanwhile stays spent', async () => {
  await saveWorkout();
  applyFreeze(1);
  server.create = refused;
  await flush();
  expect(gym().streak.freezesAvailable).toBe(0);

  server.create = () => ok({ id: 'sess-1' });
  await saveWorkout(50);
  expect(gym().streak).toMatchObject(COUNTED_STREAK);
});

test('a refused exercise leaves a workout the server did save', async () => {
  await saveWorkout();
  Object.assign(server, { create: () => ok({ id: 'sess-1' }), step: refused });
  await flush();
  expect(pendingCount()).toBe(0);
  expect(minutes()).toEqual([30, 40]);
  expect(gym().loggedDays).toEqual([{ date: TODAY, minutes: 30 }]);
  expect(gym().streak).toMatchObject(COUNTED_STREAK);
});

test('success is unchanged: the row takes its server id and today stays logged', async () => {
  await saveWorkout();
  server.create = () => ok({ id: 'sess-1' });
  await flush();
  expect(pendingCount()).toBe(0);
  expect(gym().sessions.map((s) => s.id)).toEqual(['sess-1', 'sess-0']);
  expect(gym().loggedDays).toEqual([{ date: TODAY, minutes: 30 }]);
  expect(gym().streak).toMatchObject(COUNTED_STREAK);
});
