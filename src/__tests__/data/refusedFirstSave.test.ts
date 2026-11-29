// A gym workout the server refuses on its first save, online, leaves the store at
// once: its row, its calendar day and the "logged today" flag, unless another
// workout holds the day. Real store and queue, fixed clock; fetch is mocked,
// secure-store is the in-memory jest mock.
import { useToastStore } from '@/components/display/toastStore';
import { currentStreak, useGymStore } from '@/lib/data/gymStore';
import { hydrateGym } from '@/lib/data/hooks';
import { logGymSession } from '@/lib/data/mutations';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests, pendingCount } from '@/lib/offline/queue';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const YESTERDAY = '2026-11-29';
const TODAY = '2026-11-30';

type Reply = Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;
const ok = (data: unknown): Reply => Promise.resolve({ ok: true, status: 200, json: async () => ({ data, error: null }) });
const failed = (status: number) => (): Reply =>
  Promise.resolve({ ok: false, status, json: async () => ({ data: null, error: 'Refused' }) });
const refused = failed(400);
const lost = (): Reply => Promise.reject(new TypeError('Network request failed'));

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
const SERVER_STREAK = { current: 9, longest: 9, totalGymDays: 12, lastGymDate: YESTERDAY, gymLoggedToday: false };
const COUNTED_STREAK = { current: 10, longest: 10, totalGymDays: 13, lastGymDate: TODAY, gymLoggedToday: true };

const server = { create: refused, step: () => ok({ id: 'step' }), streak: () => ok(STREAK_ROW) };

const settle = () => jest.advanceTimersByTimeAsync(0);
const gym = () => useGymStore.getState();
const minutes = () => gym().sessions.map((s) => s.durationMin);

const saveWorkout = async (durationMin = 30) => {
  logGymSession({ durationMin }, { name: 'Push', exercises: [{ name: 'Squat' }], completionRate: 1 });
  await settle();
};
const expectTakenBack = () => {
  expect(minutes()).toEqual([40]);
  expect(gym().loggedDays).toEqual([]);
  expect(gym().streak).toMatchObject(SERVER_STREAK);
  expect(pendingCount()).toBe(0);
};
const expectKept = () => {
  expect(minutes()).toEqual([30, 40]);
  expect(gym().loggedDays).toEqual([{ date: TODAY, minutes: 30 }]);
  expect(gym().streak).toMatchObject(COUNTED_STREAK);
};

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 9, 0) });
  await __resetForTests();
  gym().reset();
  Object.assign(server, { create: refused, step: () => ok({ id: 'step' }), streak: () => ok(STREAK_ROW) });
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string, init?: RequestInit) => {
    if (url.includes('/api/gym/streak')) return server.streak();
    if (init?.method !== 'POST') return ok([YESTERDAY_ROW]);
    return url.endsWith('/api/gym/sessions') ? server.create() : server.step();
  });
  await hydrateGym();
});
afterEach(() => jest.useRealTimers());

test.each([400, 401, 402, 403, 409, 422])('refused with %i: the row, the calendar day and the flag go at once', async (status) => {
  server.create = failed(status);
  await saveWorkout();
  expectTakenBack();
});

test('a refused one-tap log is taken back too', async () => {
  logGymSession();
  expect(currentStreak(gym().streak).gymLoggedToday).toBe(true);
  await settle();
  expectTakenBack();
});

test('the row and the flag show until the refusal arrives', async () => {
  let answer: () => void = () => undefined;
  server.create = () => new Promise((resolve) => (answer = () => resolve(refused())));
  await saveWorkout();
  expectKept();
  answer();
  await settle();
  expectTakenBack();
});

test('a refresh on its way when the refusal comes does not bring the workout back', async () => {
  let refuse: () => void = () => undefined;
  let answer: () => void = () => undefined;
  server.create = () => new Promise((resolve) => (refuse = () => resolve(refused())));
  server.streak = () => new Promise((resolve) => (answer = () => resolve(ok(STREAK_ROW))));
  await saveWorkout();
  const refresh = hydrateGym();
  await settle();
  refuse();
  await settle();
  answer();
  await refresh;
  expectTakenBack();
});

test('a second workout refused on a saved day: only its own row goes', async () => {
  server.create = () => ok({ id: 'sess-1' });
  await saveWorkout(30);
  server.create = refused;
  await saveWorkout(50);
  expectKept();
});

test('a second workout refused while the first is queued: only its own row goes', async () => {
  server.create = lost;
  await saveWorkout(30);
  server.create = refused;
  await saveWorkout(50);
  expectKept();
  expect(pendingCount()).toBe(1);
});

test('saving again after a refusal counts the day once', async () => {
  await saveWorkout();
  server.create = () => ok({ id: 'sess-1' });
  await saveWorkout();
  expectKept();
});

test.each([
  ['a lost reply', lost],
  ['a server error', failed(503)],
  ['a rate limit', failed(429)],
])('%s keeps the workout, queued', async (_name, create) => {
  server.create = create;
  await saveWorkout();
  expectKept();
  expect(pendingCount()).toBe(1);
});

test('a refused exercise leaves a workout the server did save', async () => {
  Object.assign(server, { create: () => ok({ id: 'sess-1' }), step: refused });
  await saveWorkout();
  expectKept();
});

test('a success answer without an id keeps the workout', async () => {
  server.create = () => ok({});
  await saveWorkout();
  expectKept();
});

test('a toast says so once for a refused first save, and not for a success or a lost reply', async () => {
  const toasts: unknown[] = [];
  const stop = useToastStore.subscribe(({ current }) => toasts.push(current));
  for (const create of [() => ok({ id: 'sess-1' }), lost]) {
    server.create = create;
    await saveWorkout();
  }
  expect(toasts).toEqual([]);

  server.create = refused;
  await saveWorkout();
  stop();
  expect(toasts).toEqual([expect.objectContaining({ message: en.gymSession.refused, tone: 'error' })]);
});

test('success is unchanged: the row takes its server id and today stays logged', async () => {
  server.create = () => ok({ id: 'sess-1' });
  await saveWorkout();
  expectKept();
  expect(gym().sessions.map((s) => s.id)).toEqual(['sess-1', 'sess-0']);
  expect(pendingCount()).toBe(0);
});
