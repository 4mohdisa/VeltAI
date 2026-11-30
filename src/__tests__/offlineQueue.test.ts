// Offline mutation queue — queue on network failure, flush on reconnect in order,
// dedupe via idempotency key, survive a restart. fetch is mocked; secure-store is
// the in-memory jest mock (moduleNameMapper).
import * as SecureStore from 'expo-secure-store';

import { ApiError } from '@/lib/api';
import {
  runOrQueue,
  flush,
  clearQueue,
  enqueue,
  loadQueue,
  pendingCount,
  queuedWrites,
  setQueueAccount,
  subscribe,
  __resetForTests,
  __resetMemoryForTests,
} from '@/lib/offline/queue';

// fetch mock modes. Typed to accept (url, init) so mock.calls are inspectable.
function offline() {
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((_url: string, _init?: RequestInit) =>
    Promise.reject(new TypeError('Network request failed')),
  );
}
function online() {
  const fn = jest.fn((_url: string, _init?: RequestInit) =>
    Promise.resolve({ ok: true, status: 201, json: async () => ({ data: { id: 'srv-1' }, error: null }) }),
  );
  (globalThis as unknown as { fetch: unknown }).fetch = fn;
  return fn;
}
function serverError() {
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((_url: string, _init?: RequestInit) =>
    Promise.resolve({ ok: false, status: 400, json: async () => ({ data: null, error: 'bad' }) }),
  );
}

beforeEach(async () => {
  await __resetForTests();
});
afterEach(() => jest.restoreAllMocks());

test('runOrQueue queues on a network failure and resolves null', async () => {
  offline();
  const res = await runOrQueue('/api/food/logs', { food_name: 'Rice', calories: 200 });
  expect(res).toBeNull();
  expect(pendingCount()).toBe(1);
});

test('runOrQueue re-throws a server error (permanent) and does NOT queue', async () => {
  serverError();
  await expect(runOrQueue('/api/food/logs', { calories: -1 })).rejects.toBeInstanceOf(ApiError);
  expect(pendingCount()).toBe(0);
});

test('flush replays queued writes in order and drains the queue', async () => {
  offline();
  await runOrQueue('/api/food/logs', { food_name: 'A' });
  await runOrQueue('/api/gym/sessions', { date: '2026-07-18' });
  expect(pendingCount()).toBe(2);

  const fetchFn = online();
  const res = await flush();
  expect(res).toEqual({ flushed: 2, remaining: 0 });
  expect(pendingCount()).toBe(0);
  // Order preserved: food first, gym second.
  expect((fetchFn.mock.calls[0][0] as string)).toContain('/api/food/logs');
  expect((fetchFn.mock.calls[1][0] as string)).toContain('/api/gym/sessions');
});

test('each replay carries a stable idempotency key (no duplicates)', async () => {
  offline();
  const m = await enqueue('/api/food/logs', { food_name: 'A' });
  const fetchFn = online();
  await flush();
  const init = fetchFn.mock.calls[0][1] as RequestInit;
  expect((init.headers as Record<string, string>)['Idempotency-Key']).toBe(m.idempotencyKey);
  // A second flush sends nothing (queue already drained → no duplicate write).
  const fetch2 = online();
  await flush();
  expect(fetch2).not.toHaveBeenCalled();
});

test('the queue survives a restart (persisted to secure-store)', async () => {
  offline();
  await runOrQueue('/api/food/logs', { food_name: 'A' });
  expect(pendingCount()).toBe(1);

  // Simulate an app restart: drop in-memory state, then rehydrate from storage.
  __resetMemoryForTests();
  expect(pendingCount()).toBe(0); // not yet loaded
  await loadQueue();
  expect(pendingCount()).toBe(1); // restored from secure-store

  const fetchFn = online();
  await flush();
  expect(fetchFn).toHaveBeenCalledTimes(1);
  expect(pendingCount()).toBe(0);
});

test('flush stops on the first error, preserving the queue', async () => {
  offline();
  await runOrQueue('/api/food/logs', { food_name: 'A' });
  await runOrQueue('/api/food/logs', { food_name: 'B' });
  // Still offline → flush drains nothing.
  const res = await flush();
  expect(res.flushed).toBe(0);
  expect(pendingCount()).toBe(2);
});

// Audit 2026-08-06: a PERMANENTLY-failing mutation at the head used to block
// the queue forever (flush broke on ANY error with no poison handling), so one
// rejected write silently froze all offline sync for the rest of time.
test('flush drops a permanently-rejected mutation instead of blocking the queue', async () => {
  offline();
  await runOrQueue('/api/food/logs', { food_name: 'Poison' });
  await runOrQueue('/api/gym/sessions', { date: '2026-07-18' });
  expect(pendingCount()).toBe(2);

  // First path 400s forever; everything else succeeds.
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string, _init?: RequestInit) =>
    String(url).includes('/api/food/logs')
      ? Promise.resolve({ ok: false, status: 400, json: async () => ({ data: null, error: 'bad' }) })
      : Promise.resolve({ ok: true, status: 201, json: async () => ({ data: { id: 'srv-2' }, error: null }) }),
  );
  const res = await flush();
  expect(res.flushed).toBe(1); // the healthy write behind the poison landed
  expect(res.remaining).toBe(0); // and the poison is gone, not parked forever
});

test('subscribe fires with the current count and on change', async () => {
  const counts: number[] = [];
  const unsub = subscribe((c) => counts.push(c));
  offline();
  await runOrQueue('/api/food/logs', { food_name: 'A' });
  unsub();
  expect(counts[0]).toBe(0); // immediate
  expect(counts[counts.length - 1]).toBe(1); // after enqueue
});

describe('a queue the Keychain could not read', () => {
  const FOOD = '/api/food/logs';
  const EDIT = '/api/food/logs/{id}';
  const stored = async () => JSON.parse((await SecureStore.getItemAsync('lume.offline.queue')) as string) as { body: unknown }[];
  const bodies = () => queuedWrites(FOOD, EDIT).map((m) => m.body);
  let read: jest.SpyInstance;

  /** Queue `A`, then launch with a Keychain that refuses every read. */
  async function launchUnread() {
    offline();
    await enqueue(FOOD, { food_name: 'A' });
    __resetMemoryForTests();
    read = jest.spyOn(SecureStore, 'getItemAsync').mockRejectedValue(new Error('keychain'));
    await loadQueue();
  }
  let warn: jest.SpyInstance;
  beforeEach(() => {
    warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  test('says nothing while there is nothing to keep', async () => {
    await launchUnread();
    await setQueueAccount('user-a');
    expect(warn).not.toHaveBeenCalled();
    await enqueue(FOOD, { food_name: 'B' });
    expect(warn).toHaveBeenCalledTimes(1);
  });

  test('is not written over by a new write, which stays in memory', async () => {
    await launchUnread();
    await enqueue(FOOD, { food_name: 'B' });
    expect(bodies()).toEqual([{ food_name: 'B' }]);
    read.mockRestore();
    expect((await stored()).map((m) => m.body)).toEqual([{ food_name: 'A' }]);
  });

  test('is read again by the next load, before the writes made since, and kept', async () => {
    await launchUnread();
    await enqueue(FOOD, { food_name: 'B' });
    read.mockRestore();
    await loadQueue();
    expect(bodies()).toEqual([{ food_name: 'A' }, { food_name: 'B' }]);
    expect((await stored()).map((m) => m.body)).toEqual([{ food_name: 'A' }, { food_name: 'B' }]);
  });

  test('is sent once it can be read', async () => {
    await launchUnread();
    read.mockRestore();
    online();
    expect(await flush()).toEqual({ flushed: 1, remaining: 0 });
    expect(await stored()).toEqual([]);
  });

  test('a write sent meanwhile does not write over it', async () => {
    await launchUnread();
    await enqueue(FOOD, { food_name: 'B' });
    online();
    expect(await flush()).toEqual({ flushed: 1, remaining: 0 });
    read.mockRestore();
    expect((await stored()).map((m) => m.body)).toEqual([{ food_name: 'A' }]);
  });

  test('an edit of a row joins the one stored for it, on the older version', async () => {
    offline();
    await enqueue(EDIT, { calories: 1, protein: 1 }, 'row-1', '1');
    __resetMemoryForTests();
    read = jest.spyOn(SecureStore, 'getItemAsync').mockRejectedValue(new Error('keychain'));
    await enqueue(EDIT, { calories: 2 }, 'row-1', '2');
    read.mockRestore();
    await loadQueue();
    expect(queuedWrites(EDIT)).toEqual([expect.objectContaining({ body: { calories: 2, protein: 1 }, version: '1' })]);
  });

  test('keeps only the writes of the account that signed in meanwhile', async () => {
    offline();
    await setQueueAccount('user-a');
    await enqueue(FOOD, { food_name: 'A' });
    await setQueueAccount(null);
    __resetMemoryForTests();
    read = jest.spyOn(SecureStore, 'getItemAsync').mockRejectedValue(new Error('keychain'));
    await setQueueAccount('user-b');
    await enqueue(FOOD, { food_name: 'B' });
    read.mockRestore();
    await loadQueue();
    expect((await stored()).map((m) => m.body)).toEqual([{ food_name: 'B' }]);
  });

  test('goes when its account is deleted', async () => {
    await launchUnread();
    await clearQueue();
    read.mockRestore();
    expect(await stored()).toEqual([]);
  });
});
