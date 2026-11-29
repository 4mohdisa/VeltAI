// A gym workout whose first save meets an expired session (401) waits in the
// offline queue under its local id and goes once the session is back. Sign-out
// empties the queue, so it never goes under another account, and workout_logged
// counts only what the server has. Real store and queue, fixed clock; fetch is
// mocked, secure-store is the in-memory jest mock.
import { useToastStore } from '@/components/display/toastStore';
import * as analytics from '@/lib/analytics';
import { setAuthTokenProvider } from '@/lib/api';
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { currentStreak, useGymStore } from '@/lib/data/gymStore';
import { hydrateGym } from '@/lib/data/hooks';
import { logGymSession, logMeal } from '@/lib/data/mutations';
import { __resetForTests, __resetMemoryForTests, flush, loadQueue, pendingCount } from '@/lib/offline/queue';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

type Reply = Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;
const ok = (data: unknown): Reply => Promise.resolve({ ok: true, status: 200, json: async () => ({ data, error: null }) });
const failed = (status: number) => (): Reply =>
  Promise.resolve({ ok: false, status, json: async () => ({ data: null, error: 'Refused' }) });
const expired = failed(401);
const saved = () => ok({ id: 'sess-1' });
const lost = (): Reply => Promise.reject(new TypeError('Network request failed'));

const server = { create: expired, step: () => ok({ id: 'step' }) };
let posts: { path: string; auth: string | null; key: string | null }[] = [];
let track: jest.SpyInstance;

const settle = () => jest.advanceTimersByTimeAsync(0);
const gym = () => useGymStore.getState();
const ids = () => gym().sessions.map((s) => s.id);
const creates = () => posts.filter((p) => p.path.endsWith('/api/gym/sessions'));
const counted = () => track.mock.calls.filter(([name]) => name === 'workout_logged').length;
const signIn = (user: string) => setAuthTokenProvider(async () => user);

const saveWorkout = async () => {
  logGymSession({ durationMin: 30 }, { name: 'Push', exercises: [{ name: 'Squat' }], completionRate: 1 });
  await settle();
};

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 9, 0) });
  await __resetForTests();
  gym().reset();
  useToastStore.getState().dismiss();
  Object.assign(server, { create: expired, step: () => ok({ id: 'step' }) });
  posts = [];
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string, init?: RequestInit) => {
    if (url.includes('/api/gym/streak')) {
      return ok({ current_streak: 9, longest_streak: 9, last_gym_date: '2026-11-29', freeze_used: false, last_freeze_date: null, total_days: 12 });
    }
    if (init?.method !== 'POST') return ok([]);
    const headers = new Headers(init.headers);
    posts.push({ path: url, auth: headers.get('Authorization'), key: headers.get('Idempotency-Key') });
    return url.endsWith('/api/gym/sessions') ? server.create() : server.step();
  });
  track = jest.spyOn(analytics, 'track');
  signIn('user-a');
});
afterEach(() => {
  track.mockRestore();
  setAuthTokenProvider(async () => null);
  jest.useRealTimers();
});

test('a 401 keeps the workout queued under its local id, with no refused message', async () => {
  await saveWorkout();
  const [localId] = ids();

  expect(pendingCount()).toBe(1);
  expect(creates()).toEqual([expect.objectContaining({ key: localId })]);
  expect(currentStreak(gym().streak).gymLoggedToday).toBe(true);
  expect(useToastStore.getState().current).toBeNull();
});

test('it replays once when the session is back, under the same key', async () => {
  await saveWorkout();
  const [localId] = ids();
  await flush();
  expect(pendingCount()).toBe(1);

  posts = [];
  server.create = saved;
  await flush();
  await flush();

  expect(posts.map((p) => [p.path.replace(/^.*\/api/, '/api'), p.key])).toEqual([
    ['/api/gym/sessions', localId],
    ['/api/gym/sessions/sess-1/exercises', localId],
    ['/api/gym/sessions/sess-1/complete', localId],
  ]);
  expect(ids()).toEqual(['sess-1']);
  expect(pendingCount()).toBe(0);
});

test('it survives a restart, and a refresh, under its local id', async () => {
  await saveWorkout();
  const [localId] = ids();
  __resetMemoryForTests();
  gym().reset();
  await hydrateGym();
  expect(ids()).toEqual([localId]);
  expect(currentStreak(gym().streak).gymLoggedToday).toBe(true);
});

test('a session that expires after the create resumes at the exercises', async () => {
  Object.assign(server, { create: saved, step: expired });
  await saveWorkout();
  expect(pendingCount()).toBe(1);

  posts = [];
  server.step = () => ok({ id: 'step' });
  await flush();
  expect(creates()).toEqual([]);
  expect(posts).toHaveLength(2);
  expect(pendingCount()).toBe(0);
});

test('sign-out empties the queue, and the next account sends none of it', async () => {
  await saveWorkout();
  expect(pendingCount()).toBe(1);
  await resetAllStores();
  expect(pendingCount()).toBe(0);

  posts = [];
  server.create = saved;
  signIn('user-b');
  __resetMemoryForTests();
  await loadQueue();
  await flush();
  expect(posts).toEqual([]);

  await saveWorkout();
  expect(creates()).toEqual([expect.objectContaining({ auth: 'Bearer user-b' })]);
});

test.each([
  ['a 401', expired],
  ['a lost reply', lost],
  ['a refusal', failed(400)],
])('a workout on the wire at sign-out leaves nothing for the next account after %s', async (_name, reply) => {
  let answer: () => void = () => undefined;
  server.create = () => new Promise((resolve, reject) => (answer = () => void reply().then(resolve, reject)));
  await saveWorkout();
  await resetAllStores();
  answer();
  await settle();
  expect(pendingCount()).toBe(0);
  expect(useToastStore.getState().current).toBeNull();

  posts = [];
  signIn('user-b');
  __resetMemoryForTests();
  await flush();
  expect(posts).toEqual([]);
});

test('nor is a meal on the wire at sign-out', async () => {
  let drop: () => void = () => undefined;
  server.step = () => new Promise((_resolve, reject) => (drop = () => reject(new TypeError('Network request failed'))));
  logMeal('Lunch', { name: 'Soup', quantityG: 100, calories: 80, protein: 4, carbs: 10, fat: 2 });
  await settle();
  await resetAllStores();
  drop();
  await settle();
  expect(pendingCount()).toBe(0);
});

test.each([
  ['a 401', expired],
  ['a lost reply', lost],
])('workout_logged waits while %s keeps it queued, then counts once', async (_name, reply) => {
  server.create = reply;
  await saveWorkout();
  await flush();
  expect(pendingCount()).toBe(1);
  expect(counted()).toBe(0);

  Object.assign(server, { create: saved, step: lost });
  await flush();
  expect(counted()).toBe(1);
  server.step = () => ok({ id: 'step' });
  await flush();
  expect(pendingCount()).toBe(0);
  expect(counted()).toBe(1);
});

test('workout_logged counts a workout saved at once, and not a refused one', async () => {
  server.create = failed(400);
  await saveWorkout();
  expect(counted()).toBe(0);
  server.create = saved;
  await saveWorkout();
  expect(track.mock.calls.filter(([name]) => name === 'workout_logged')).toEqual([['workout_logged']]);
});
