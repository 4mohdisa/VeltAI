// hydrateGym while a gym workout has not reached the server: the workout's row
// and the "logged today" flag stay, everything synced is the server's. Real store
// and queue, fixed clock; fetch is mocked, secure-store is the in-memory jest mock.
import { currentStreak, useGymStore } from '@/lib/data/gymStore';
import { hydrateGym } from '@/lib/data/hooks';
import { logGymSession } from '@/lib/data/mutations';
import { __resetForTests, __resetMemoryForTests, flush, pendingCount } from '@/lib/offline/queue';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const YESTERDAY = '2026-11-29';
const TODAY = '2026-11-30';
const TOMORROW = '2026-12-01';
const NOW = new Date(2026, 10, 30, 9, 0);

type Reply = Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;
const ok = (data: unknown): Reply => Promise.resolve({ ok: true, status: 200, json: async () => ({ data, error: null }) });
const rejected = (): Reply =>
  Promise.resolve({ ok: false, status: 400, json: async () => ({ data: null, error: 'Bad request' }) });
const offline = (): Reply => Promise.reject(new TypeError('Network request failed'));

const sessionRow = (id: string, date: string, minutes: number) => ({
  id,
  user_id: 'u1',
  date,
  name: null,
  notes: null,
  duration_minutes: minutes,
  created_at: `${date}T08:00:00Z`,
});
const streakRow = (lastGymDate: string, current: number, total: number) => ({
  current_streak: current,
  longest_streak: 9,
  last_gym_date: lastGymDate,
  freeze_used: false,
  last_freeze_date: null,
  total_days: total,
});

// The server holds one workout, yesterday's; each test changes what it answers.
const server = { sessions: () => ok([]), streak: () => ok(null), create: offline, step: () => ok({ id: 'step' }) };
const serverHas = (lastGymDate: string, current: number, total: number, rows: unknown[]) =>
  Object.assign(server, { sessions: () => ok(rows), streak: () => ok(streakRow(lastGymDate, current, total)) });
const YESTERDAY_ROW = sessionRow('sess-0', YESTERDAY, 40);

const settle = () => jest.advanceTimersByTimeAsync(0);
const gym = () => useGymStore.getState();
const loggedToday = () => currentStreak(gym().streak).gymLoggedToday;
const rowIds = () => gym().sessions.map((s) => s.id);
const rowOf = (minutes: number) => gym().sessions.find((s) => s.durationMin === minutes);

const saveWorkout = async (durationMin = 30) => {
  logGymSession({ durationMin }, { name: 'Push', exercises: [{ name: 'Squat' }], completionRate: 1 });
  await settle();
};

beforeEach(async () => {
  jest.useFakeTimers({ now: NOW });
  await __resetForTests();
  gym().reset();
  Object.assign(server, { create: offline, step: () => ok({ id: 'step' }) });
  serverHas(YESTERDAY, 3, 12, [YESTERDAY_ROW]);
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string, init?: RequestInit) => {
    if (url.includes('/api/gym/streak')) return server.streak();
    if (init?.method !== 'POST') return server.sessions();
    return url.endsWith('/api/gym/sessions') ? server.create() : server.step();
  });
});
afterEach(() => jest.useRealTimers());

test('a queued workout survives a refresh, and synced sessions are the server’s', async () => {
  await saveWorkout();
  const localId = rowOf(30)?.id;
  await hydrateGym();

  expect(pendingCount()).toBe(1);
  expect(rowIds()).toEqual([localId, 'sess-0']);

  serverHas(YESTERDAY, 3, 12, [sessionRow('sess-0', YESTERDAY, 55)]);
  await hydrateGym();
  expect(rowIds()).toEqual([localId, 'sess-0']);
  expect(rowOf(55)?.id).toBe('sess-0');
});

test('today stays logged after a refresh while queued, and counts once however often it refreshes', async () => {
  await saveWorkout();
  await hydrateGym();
  await hydrateGym();

  expect(loggedToday()).toBe(true);
  expect(gym().streak).toMatchObject({ lastGymDate: TODAY, current: 4, longest: 9, totalGymDays: 13 });
});

test('two queued workouts both stay', async () => {
  await saveWorkout(30);
  await saveWorkout(50);
  await hydrateGym();
  expect(gym().sessions.map((s) => s.durationMin)).toEqual([50, 30, 40]);
});

test('with nothing queued, the sessions and the flag are the server’s', async () => {
  server.create = () => ok({ id: 'sess-1' });
  await saveWorkout();
  await hydrateGym();
  expect(rowIds()).toEqual(['sess-0']);
  expect(loggedToday()).toBe(false);
});

test('once the queued workout syncs, its row and the flag match the server', async () => {
  await saveWorkout();
  await hydrateGym();
  server.create = () => ok({ id: 'sess-1' });
  await flush();
  expect(rowIds()).toEqual(['sess-1', 'sess-0']);

  serverHas(TODAY, 4, 13, [sessionRow('sess-1', TODAY, 30), YESTERDAY_ROW]);
  await hydrateGym();
  expect(rowIds()).toEqual(['sess-1', 'sess-0']);
  expect(loggedToday()).toBe(true);
  expect(gym().streak).toMatchObject({ current: 4, totalGymDays: 13 });
});

test('a queued workout the server refuses is gone at the next refresh, and so is the flag', async () => {
  await saveWorkout();
  await hydrateGym();
  server.create = rejected;
  await flush();
  await hydrateGym();
  expect(rowIds()).toEqual(['sess-0']);
  expect(loggedToday()).toBe(false);
});

test('a workout whose create landed but not its exercises shows once', async () => {
  server.create = () => ok({ id: 'sess-1' });
  server.step = offline;
  await saveWorkout();
  expect(pendingCount()).toBe(1);

  serverHas(TODAY, 4, 13, [sessionRow('sess-1', TODAY, 30), YESTERDAY_ROW]);
  await hydrateGym();
  expect(rowIds()).toEqual(['sess-1', 'sess-0']);
  expect(gym().streak).toMatchObject({ current: 4, totalGymDays: 13 });
});

test('a refresh that reads the row before the create answers shows it once', async () => {
  let answer: (row: unknown) => void = () => undefined;
  server.create = () => new Promise((resolve) => (answer = (row) => resolve(ok(row))));
  await saveWorkout();
  serverHas(TODAY, 4, 13, [sessionRow('sess-1', TODAY, 30), YESTERDAY_ROW]);
  await hydrateGym();
  expect(loggedToday()).toBe(true);

  answer({ id: 'sess-1' });
  await settle();
  expect(rowIds()).toEqual(['sess-1', 'sess-0']);
});

test('a workout that syncs while an older answer is on its way is kept', async () => {
  await saveWorkout();
  let answer: (rows: unknown) => void = () => undefined;
  server.sessions = () => new Promise((resolve) => (answer = (rows) => resolve(ok(rows))));
  const refresh = hydrateGym();
  await settle();
  server.create = () => ok({ id: 'sess-1' });
  await flush();
  answer([YESTERDAY_ROW]);
  await refresh;

  expect(rowIds()).toEqual(['sess-1', 'sess-0']);
  expect(loggedToday()).toBe(true);
});

test('after a restart, a workout still queued for today keeps today logged', async () => {
  await saveWorkout();
  __resetMemoryForTests();
  gym().reset();
  await hydrateGym();
  expect(loggedToday()).toBe(true);
});

test('queued yesterday: the row stays under its own day and today is not logged', async () => {
  await saveWorkout();
  jest.setSystemTime(new Date(2026, 11, 1, 9, 0));
  await hydrateGym();
  expect(rowOf(30)?.date).toBe('Yesterday');
  expect(gym().streak.lastGymDate).not.toBe(TOMORROW);
  expect(loggedToday()).toBe(false);
});
