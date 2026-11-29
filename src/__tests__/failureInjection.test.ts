// PHASE4_ROWS.md row 24: failure injection below the screens. fetch is mocked
// and the clock is fake; secure-store is the in-memory jest mock. Retries,
// timeouts and 5xx handling are already pinned in productionReadiness.test.ts.
// The Food tab's own error states are in render/failureInjection.render.test.tsx.
import { api, ApiError, setAuthTokenProvider, setTokenRefreshHandler, setUnauthorizedHandler } from '@/lib/api';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { todayISO } from '@/lib/data/mappers';
import { deleteFoodItem, logMeal } from '@/lib/data/mutations';
import { enqueue, flush, loadQueue, pendingCount, __resetForTests, __resetMemoryForTests } from '@/lib/offline/queue';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const SERVER_ID = '11111111-1111-4111-8111-111111111111';
const OATS = { name: 'Oats', quantityG: 100, calories: 200, protein: 10, carbs: 30, fat: 4 };

type Reply = { ok: boolean; status: number; json: () => Promise<unknown> };
const reply = (status: number, body: unknown): Reply => ({ ok: status < 400, status, json: async () => body });
const ok = (data: unknown, status = 200) => reply(status, { data, error: null });
const unauthorized = () => reply(401, { data: null, error: 'unauthorized' });
/** A body cut off mid-JSON, or a captive portal's HTML page. */
const unreadable = (status = 200): Reply => ({
  ok: status < 400,
  status,
  json: () => Promise.reject(new SyntaxError('Unexpected end of JSON input')),
});

function setFetch(impl: (url: string, init: RequestInit) => Reply | Promise<Reply>) {
  const fn = jest.fn(async (url: string, init: RequestInit) => impl(url, init));
  (globalThis as unknown as { fetch: unknown }).fetch = fn;
  return fn;
}
const offline = () => setFetch(() => Promise.reject(new TypeError('Network request failed')));
const header = (init: RequestInit, name: string) => (init.headers as Record<string, string>)[name];
const postsOf = (fn: ReturnType<typeof setFetch>) =>
  fn.mock.calls.filter(([, init]) => init.method === 'POST').map(([, init]) => ({ init, body: JSON.parse(String(init.body)) }));

const settle = () => jest.advanceTimersByTimeAsync(0);
const itemsOn = (day: string) => (useFoodStore.getState().byDate[day] ?? []).flatMap((m) => m.items);
const caloriesOn = (day: string) => (useFoodStore.getState().byDate[day] ?? []).reduce((sum, m) => sum + m.calories, 0);

const serverRow = (date: string) => ({
  id: SERVER_ID,
  user_id: 'u1',
  date,
  meal_type: 'Lunch',
  food_name: OATS.name,
  brand: null,
  barcode: null,
  quantity: 100,
  unit: 'g',
  calories: OATS.calories,
  protein: OATS.protein,
  carbs: OATS.carbs,
  fat: OATS.fat,
  fibre: 0,
  source: 'manual',
  created_at: `${date}T02:00:00Z`,
});

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 12, 0, 0) });
  await __resetForTests();
  useFoodStore.getState().reset();
  useFoodStore.setState({ byDate: {}, meals: [] });
});
afterEach(() => {
  setAuthTokenProvider(() => Promise.resolve(null));
  setTokenRefreshHandler(null);
  setUnauthorizedHandler(() => {});
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('token expiry in the middle of a session', () => {
  test('one refresh, one retry with the new token, and nobody is signed out', async () => {
    const signOut = jest.fn();
    const refresh = jest.fn(async () => 'fresh');
    setAuthTokenProvider(async () => 'stale');
    setTokenRefreshHandler(refresh);
    setUnauthorizedHandler(signOut);
    const fn = setFetch((_url, init) => (header(init, 'Authorization') === 'Bearer fresh' ? ok([serverRow(todayISO())]) : unauthorized()));

    await hydrateFoodLog();

    expect(caloriesOn(todayISO())).toBe(OATS.calories);
    expect(fn).toHaveBeenCalledTimes(2);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(signOut).not.toHaveBeenCalled();
  });

  test('a refresh that yields no token takes the sign-out path once and rejects readably', async () => {
    const signOut = jest.fn();
    setAuthTokenProvider(async () => 'stale');
    setTokenRefreshHandler(async () => null);
    setUnauthorizedHandler(signOut);
    setFetch(unauthorized);

    await expect(hydrateFoodLog()).rejects.toMatchObject({ name: 'ApiError', status: 401 });
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  test('a queued write that meets an expired session is kept, and lands after the refresh', async () => {
    await enqueue('/api/food/logs', { food_name: 'Oats' }, 'key-1');
    setFetch(unauthorized);
    expect(await flush()).toEqual({ flushed: 0, remaining: 1 });

    const fn = setFetch(() => ok({ id: SERVER_ID }, 201));
    expect(await flush()).toEqual({ flushed: 1, remaining: 0 });
    expect(postsOf(fn).map(({ init }) => header(init, 'Idempotency-Key'))).toEqual(['key-1']);
  });
});

describe('partial or malformed responses', () => {
  test.each([
    ['a truncated body', unreadable()],
    ['a bare null', reply(200, null)],
    ['a bare string', reply(200, 'ok')],
    ['an array with no envelope', reply(200, [])],
    ['an envelope with no data', reply(200, {})],
  ])('%s is a readable ApiError, never a TypeError or a silent success', async (_name, res) => {
    setFetch(() => res);
    const e = await api.goals.get().catch((err: unknown) => err);
    expect(e).toBeInstanceOf(ApiError);
    expect((e as ApiError).message).toBe('invalid response envelope');
  });

  test('a null day leaves the rows already on the device alone', async () => {
    offline();
    logMeal('Lunch', OATS);
    await settle();
    setFetch(() => ok(null));
    await expect(hydrateFoodLog()).rejects.toBeInstanceOf(Error);
    expect(caloriesOn(todayISO())).toBe(OATS.calories);
  });

  test('a log whose success answer is unreadable is replayed under the same key', async () => {
    const first = setFetch(() => unreadable(201));
    logMeal('Lunch', OATS);
    await settle();
    expect(pendingCount()).toBe(1);

    const second = setFetch(() => ok(serverRow(todayISO()), 201));
    expect(await flush()).toEqual({ flushed: 1, remaining: 0 });
    const keys = [...postsOf(first), ...postsOf(second)].map(({ init }) => header(init, 'Idempotency-Key'));
    expect(keys).toHaveLength(2);
    expect(new Set(keys).size).toBe(1);
    expect(itemsOn(todayISO()).map((it) => it.id)).toEqual([SERVER_ID]);
  });

  test.each([
    ['null', null],
    ['an empty object', {}],
  ])('a queued write answered with %s does not jam the queue or lose its local id', async (_name, data) => {
    offline();
    const localId = logMeal('Lunch', OATS);
    await settle();
    setFetch(() => ok(data, 201));

    expect(await flush()).toEqual({ flushed: 1, remaining: 0 });
    expect(itemsOn(todayISO()).map((it) => it.id)).toEqual([localId]);
  });

  test('a direct create answered with an empty object keeps its local id', async () => {
    setFetch(() => ok({}, 201));
    const localId = logMeal('Lunch', OATS);
    await settle();
    expect(itemsOn(todayISO()).map((it) => it.id)).toEqual([localId]);
  });
});

describe('a food log written offline syncs once', () => {
  test('one POST on reconnect, none on a second replay, and no double count after a refresh', async () => {
    offline();
    logMeal('Lunch', OATS);
    await settle();
    expect(pendingCount()).toBe(1);

    await jest.advanceTimersByTimeAsync(60 * 60 * 1000); // an hour with no signal
    const fn = setFetch((_url, init) => (init.method === 'POST' ? ok(serverRow(todayISO()), 201) : ok([serverRow(todayISO())])));
    // Reconnect and foreground fire together, then the app is foregrounded again.
    await Promise.all([flush(), flush()]);
    expect(await flush()).toEqual({ flushed: 0, remaining: 0 });
    // And the next launch has nothing left to send.
    __resetMemoryForTests();
    await loadQueue();
    expect(await flush()).toEqual({ flushed: 0, remaining: 0 });

    expect(postsOf(fn)).toHaveLength(1);
    expect(header(postsOf(fn)[0].init, 'Idempotency-Key')).toBeTruthy();

    await hydrateFoodLog();
    expect(itemsOn(todayISO()).map((it) => it.id)).toEqual([SERVER_ID]);
    expect(caloriesOn(todayISO())).toBe(OATS.calories);
  });

  test('a log that lands after another day was opened still counts once', async () => {
    const day = todayISO();
    offline();
    logMeal('Lunch', OATS);
    await settle();
    useFoodStore.getState().setSelectedDate('2026-11-20');
    setFetch((_url, init) => (init.method === 'POST' ? ok(serverRow(day), 201) : ok([serverRow(day)])));
    await flush();
    await hydrateFoodLog(day);
    expect(itemsOn(day).map((it) => it.id)).toEqual([SERVER_ID]);
    expect(caloriesOn(day)).toBe(OATS.calories);
  });

  test('a delete from a sheet opened before the row landed removes it here and on the server', async () => {
    offline();
    const localId = logMeal('Lunch', OATS);
    await settle();
    const fn = setFetch(() => ok(serverRow(todayISO()), 201));
    await flush();
    deleteFoodItem(localId);
    await settle();
    expect(itemsOn(todayISO())).toEqual([]);
    expect(fn.mock.calls.filter(([, init]) => init.method === 'DELETE').map(([url]) => url)).toEqual([
      expect.stringContaining(`/api/food/logs/${SERVER_ID}`),
    ]);
  });
});

describe('clock and time zone change', () => {
  /** Read every local date as if the device were `offsetHours` from UTC. */
  function inZone(timeZone: string, offsetHours: number) {
    const shifted = (d: Date) => new Date(d.getTime() + offsetHours * 60 * 60 * 1000);
    jest.spyOn(Date.prototype, 'getFullYear').mockImplementation(function (this: Date) { return shifted(this).getUTCFullYear(); });
    jest.spyOn(Date.prototype, 'getMonth').mockImplementation(function (this: Date) { return shifted(this).getUTCMonth(); });
    jest.spyOn(Date.prototype, 'getDate').mockImplementation(function (this: Date) { return shifted(this).getUTCDate(); });
    const options = Intl.DateTimeFormat().resolvedOptions();
    jest.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({ ...options, timeZone });
  }

  /** Start the app's day here, with nothing logged. */
  function openApp(utc: string) {
    jest.setSystemTime(new Date(utc));
    useFoodStore.getState().reset();
    useFoodStore.setState({ byDate: {}, meals: [] });
  }
  const online = () => setFetch(() => ok(serverRow('ignored'), 201));

  test('midnight passes with the app open: the next log belongs to the new day', async () => {
    inZone('Australia/Sydney', 11);
    openApp('2026-11-30T12:59:00Z'); // 23:59 on 30 Nov in Sydney
    const before = online();
    logMeal('Dinner', OATS);
    await settle();
    jest.setSystemTime(new Date('2026-11-30T13:01:00Z')); // 00:01 on 1 Dec
    const after = online();
    logMeal('Breakfast', OATS);
    await settle();

    expect(postsOf(before).map(({ body }) => body.date)).toEqual(['2026-11-30']);
    expect(postsOf(after).map(({ body }) => body.date)).toEqual(['2026-12-01']);
    expect(caloriesOn('2026-11-30')).toBe(OATS.calories);
    expect(caloriesOn('2026-12-01')).toBe(OATS.calories);
    expect(useFoodStore.getState().selectedDate).toBe('2026-12-01');
    expect(useFoodStore.getState().meals).toBe(useFoodStore.getState().byDate['2026-12-01']);
  });

  test('flying west, back over midnight: the log follows the new zone and tells the server which', async () => {
    inZone('Australia/Sydney', 11);
    openApp('2026-11-30T14:00:00Z'); // 01:00 on 1 Dec in Sydney
    const sydney = online();
    logMeal('Snacks', OATS);
    await settle();
    inZone('America/Los_Angeles', -8); // the same instant is 06:00 on 30 Nov
    const losAngeles = online();
    logMeal('Breakfast', OATS);
    await settle();

    expect(postsOf(sydney).map(({ init, body }) => [body.date, header(init, 'X-Timezone')])).toEqual([['2026-12-01', 'Australia/Sydney']]);
    expect(postsOf(losAngeles).map(({ init, body }) => [body.date, header(init, 'X-Timezone')])).toEqual([['2026-11-30', 'America/Los_Angeles']]);
    expect(caloriesOn('2026-12-01')).toBe(OATS.calories);
    expect(caloriesOn('2026-11-30')).toBe(OATS.calories);
  });

  test('a log queued before midnight replays under the day it was eaten, and counts once', async () => {
    inZone('Australia/Sydney', 11);
    openApp('2026-11-30T12:59:00Z');
    offline();
    logMeal('Dinner', OATS);
    await settle();
    jest.setSystemTime(new Date('2026-11-30T13:01:00Z'));
    const fn = setFetch((_url, init) =>
      init.method === 'POST' ? ok(serverRow('2026-11-30'), 201) : ok([serverRow('2026-11-30')]),
    );
    await flush();
    await hydrateFoodLog('2026-11-30');

    expect(postsOf(fn).map(({ body }) => body.date)).toEqual(['2026-11-30']);
    expect(caloriesOn('2026-11-30')).toBe(OATS.calories);
    expect(caloriesOn('2026-12-01')).toBe(0);
  });

  test('a past day the user chose stays chosen when the date changes', async () => {
    inZone('Australia/Sydney', 11);
    openApp('2026-11-30T12:59:00Z');
    useFoodStore.getState().setSelectedDate('2026-11-20');
    jest.setSystemTime(new Date('2026-11-30T13:01:00Z'));
    const fn = online();
    logMeal('Lunch', OATS);
    await settle();
    expect(postsOf(fn).map(({ body }) => body.date)).toEqual(['2026-11-20']);
    expect(useFoodStore.getState().selectedDate).toBe('2026-11-20');
  });
});
