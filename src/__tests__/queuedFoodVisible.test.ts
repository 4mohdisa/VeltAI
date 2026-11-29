// PHASE4_ROWS.md row 25: a food log waiting in the offline queue stays on its day
// through a refresh, and the server's row replaces it exactly once. fetch is
// mocked; secure-store is the in-memory jest mock. Scan confirms are keyed by
// scan session, as the real route does (backend/internal/scan).
import type { FoodLogInput, ScanConfirmInput, ScanResults } from '@/lib/api';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { deleteFoodItem, logMeal, saveFoodLog } from '@/lib/data/mutations';
import { saveScannedItem } from '@/lib/data/scan';
import { enqueue, flush, pendingCount, runOrQueue, __resetForTests, __resetMemoryForTests } from '@/lib/offline/queue';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const DAY = '2026-03-02';
const OTHER_DAY = '2026-03-03';
const ID = (n: number) => `11111111-1111-4111-8111-11111111111${n}`;
const OATS = { name: 'Oats', quantityG: 100, calories: 200, protein: 10, carbs: 30, fat: 4 };
const body = (date: string): FoodLogInput & { date: string } => ({
  date, meal_type: 'Lunch', food_name: 'Oats', quantity: 100, unit: 'g', calories: 200, protein: 10, carbs: 30, fat: 4, source: 'label_scan',
});

type Row = FoodLogInput & { id: string; status?: string; scan_results?: ScanResults };
let online: boolean;
let serverFails: boolean;
let rows: Row[];
/** Set to hold GET answers back, as a slow read would be. */
let holdReads: Promise<void> | null;

const json = (data: unknown) => ({ ok: true, status: 200, json: async () => ({ data, error: null }) });
const settle = () => new Promise((r) => setImmediate(r));

beforeEach(async () => {
  online = false;
  serverFails = false;
  rows = [];
  holdReads = null;
  await __resetForTests();
  useFoodStore.getState().reset();
  useFoodStore.setState({ byDate: {}, meals: [] });
  useFoodStore.getState().setSelectedDate(DAY);
  const byKey = new Map<string, Row>();
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async (url: string, init: RequestInit) => {
    if (!online) throw new TypeError('Network request failed');
    if (init.method === 'POST') {
      if (serverFails) return { ok: false, status: 500, json: async () => ({ data: null, error: 'boom' }) };
      const sent = JSON.parse(String(init.body)) as ScanConfirmInput;
      const scanned = rows.find((r) => r.scan_results && r.scan_results.scan_session_id === sent.scan_session_id);
      if (scanned) return json(Object.assign(scanned, sent, { status: 'confirmed' }));
      const key = (init.headers as Record<string, string>)['Idempotency-Key'];
      const row = byKey.get(key) ?? { ...(JSON.parse(String(init.body)) as FoodLogInput), fibre: 0, id: ID(byKey.size) };
      if (!byKey.has(key)) rows.push(row);
      byKey.set(key, row);
      return json(row);
    }
    if (init.method === 'DELETE') return json({ deleted: true });
    const date = new URL(url).searchParams.get('date');
    const answer = rows.filter((r) => r.date === date).map((r) => ({ ...r, created_at: `${r.date}T02:00:00Z` }));
    await holdReads;
    return json(answer);
  });
});
afterEach(() => jest.restoreAllMocks());

const itemsOn = (day: string) => (useFoodStore.getState().byDate[day] ?? []).flatMap((m) => m.items);
const caloriesOn = (day: string) => (useFoodStore.getState().byDate[day] ?? []).reduce((sum, m) => sum + m.calories, 0);
/** Force-quit and reopen: only the persisted queue survives. */
const restart = () => {
  __resetMemoryForTests();
  useFoodStore.setState({ byDate: {}, meals: [] });
};
const offlineRefresh = () => hydrateFoodLog(DAY).catch(() => undefined);

test('a queued log stays after a refresh, once, marked with its queue key and counted', async () => {
  await saveFoodLog('Lunch', OATS, body(DAY));
  online = true; // the server answers the read, but the write is still queued
  await hydrateFoodLog(DAY);
  await hydrateFoodLog(DAY);

  expect(pendingCount()).toBe(1);
  expect(itemsOn(DAY)).toEqual([expect.objectContaining({ name: 'Oats', calories: 200, pending: false, queueKey: expect.any(String) })]);
  expect(caloriesOn(DAY)).toBe(200);
  expect(useFoodStore.getState().meals).toBe(useFoodStore.getState().byDate[DAY]);
});

test('it sits beside the server rows of the same meal', async () => {
  rows = [{ ...body(DAY), id: ID(9), food_name: 'Rice', calories: 300, fibre: 0 }];
  await saveFoodLog('Lunch', OATS, body(DAY));
  online = true;
  await hydrateFoodLog(DAY);
  expect(itemsOn(DAY).map((it) => it.name)).toEqual(['Rice', 'Oats']);
  expect(useFoodStore.getState().byDate[DAY]).toHaveLength(1);
  expect(caloriesOn(DAY)).toBe(500);
});

test('once synced the server row replaces it, with no duplicate before or after a refresh', async () => {
  await saveFoodLog('Lunch', OATS, body(DAY));
  online = true;
  await hydrateFoodLog(DAY);
  await flush();
  expect(itemsOn(DAY).map((it) => it.id)).toEqual([ID(0)]);
  await hydrateFoodLog(DAY);
  expect(itemsOn(DAY).map((it) => it.id)).toEqual([ID(0)]);
  expect(itemsOn(DAY)[0].queueKey).toBeUndefined();
  expect(caloriesOn(DAY)).toBe(200);
});

test('after a restart it is rebuilt from the queue, offline included, and then replaced once', async () => {
  await saveFoodLog('Lunch', OATS, body(DAY));
  restart();
  await offlineRefresh();
  await offlineRefresh();
  expect(itemsOn(DAY)).toEqual([expect.objectContaining({ name: 'Oats', quantityG: 100, calories: 200, queueKey: expect.any(String) })]);

  online = true;
  await hydrateFoodLog(DAY);
  expect(caloriesOn(DAY)).toBe(200);
  await flush();
  expect(itemsOn(DAY).map((it) => it.id)).toEqual([ID(0)]);
  await hydrateFoodLog(DAY);
  expect(itemsOn(DAY).map((it) => it.id)).toEqual([ID(0)]);
});

test('a write that lands while the refresh is in flight is neither lost nor doubled', async () => {
  await saveFoodLog('Lunch', OATS, body(DAY));
  online = true;
  let release = () => {};
  holdReads = new Promise((resolve) => (release = resolve));
  const refresh = hydrateFoodLog(DAY); // reads the day before the write lands
  await settle();
  await flush();
  release();
  await refresh;
  expect(itemsOn(DAY).map((it) => it.id)).toEqual([ID(0)]);
  expect(caloriesOn(DAY)).toBe(200);
});

test('a write that lands while a refresh that already holds its row is in flight shows once', async () => {
  await saveFoodLog('Lunch', OATS, body(DAY));
  rows = [{ ...body(DAY), id: ID(0), fibre: 0 }]; // stored, then the answer was lost
  online = true;
  let release = () => {};
  holdReads = new Promise((resolve) => (release = resolve));
  const refresh = hydrateFoodLog(DAY);
  await settle();
  await flush();
  release();
  await refresh;
  expect(itemsOn(DAY).map((it) => it.id)).toEqual([ID(0)]);
  expect(caloriesOn(DAY)).toBe(200);
});

test('a write the server already stored, whose answer is still to come, ends up shown once', async () => {
  await saveFoodLog('Lunch', OATS, body(DAY));
  rows = [{ ...body(DAY), id: ID(0), fibre: 0 }]; // stored, then the answer was lost
  online = true;
  await hydrateFoodLog(DAY);
  rows = []; // the mock's own POST adds the row back, under the same id
  await flush();
  expect(itemsOn(DAY).map((it) => it.id)).toEqual([ID(0)]);
  expect(caloriesOn(DAY)).toBe(200);
});

test('a queued log for another day does not show on this one', async () => {
  await saveFoodLog('Lunch', OATS, body(OTHER_DAY));
  online = true;
  await hydrateFoodLog(DAY);
  expect(itemsOn(DAY)).toEqual([]);
  await hydrateFoodLog(OTHER_DAY);
  expect(itemsOn(OTHER_DAY)).toHaveLength(1);
});

test('only food logs are read from the queue', async () => {
  await enqueue('/api/gym/sessions', { date: DAY });
  online = true;
  await hydrateFoodLog(DAY);
  expect(itemsOn(DAY)).toEqual([]);
});

test('with an empty queue the list is the server list, and a failed read changes nothing', async () => {
  rows = [{ ...body(DAY), id: ID(9), fibre: 0 }];
  online = true;
  await hydrateFoodLog(DAY);
  expect(itemsOn(DAY).map((it) => it.id)).toEqual([ID(9)]);
  const before = useFoodStore.getState().byDate[DAY];
  online = false;
  await offlineRefresh();
  expect(useFoodStore.getState().byDate[DAY]).toBe(before);
}, 15_000);

test('a log made on the Food tab is not rebuilt beside its own row', async () => {
  logMeal('Lunch', OATS);
  await settle();
  online = true;
  await hydrateFoodLog(DAY);
  expect(itemsOn(DAY)).toHaveLength(1);
});

test.each([
  ['a quick add or label scan', () => saveFoodLog('Lunch', OATS, body(DAY))],
  ['a Food tab log', async () => logMeal('Lunch', OATS)],
])('deleting %s that is still queued takes the write back, so a refresh does not bring it back', async (_name, log) => {
  await log();
  await settle();
  expect(pendingCount()).toBe(1);
  deleteFoodItem(itemsOn(DAY)[0].id);
  await settle();
  expect(pendingCount()).toBe(0);
  online = true;
  await hydrateFoodLog(DAY);
  expect(itemsOn(DAY)).toEqual([]);
});

test('taking back the write being sent does not drop the one behind it', async () => {
  await saveFoodLog('Lunch', OATS, body(DAY));
  await runOrQueue('/api/food/logs', body(OTHER_DAY));
  online = true;
  const syncing = flush();
  deleteFoodItem(itemsOn(DAY)[0].id);
  await syncing;
  expect(rows.map((r) => r.date)).toEqual(expect.arrayContaining([OTHER_DAY]));
  expect(pendingCount()).toBe(0);
});

describe('a scan confirmed while offline', () => {
  const SESSION = 'sess-1';
  /** The server's unconfirmed copy of the scan, filed on DAY. */
  const readyOnServer = (): Row => ({ ...body(DAY), id: ID(5), fibre: 0, food_name: 'Estimate', calories: 999, source: 'scan', status: 'ready', scan_results: { scan_session_id: SESSION } });
  /** The same scan under review on this device, filed on DAY. */
  const reviewRow = () => {
    const id = useFoodStore.getState().logMeal('Lunch', OATS, 'photo', true, DAY);
    useFoodStore.getState().resolvePending(id, OATS);
    useFoodStore.getState().updateScannedItem(id, { status: 'ready', scanSessionId: SESSION, estimatedWeightG: 100 });
    return id;
  };
  const confirmOffline = async (id = reviewRow()) => {
    rows = [readyOnServer()];
    saveScannedItem(id);
    await settle();
  };

  test('shows once through a refresh, counted, and not as the review card the server still holds', async () => {
    await confirmOffline();
    expect(pendingCount()).toBe(1);
    online = true;
    await hydrateFoodLog(DAY);
    await hydrateFoodLog(DAY);
    expect(itemsOn(DAY)).toEqual([expect.objectContaining({ name: 'Oats', status: 'confirmed', pending: false, queueKey: expect.any(String) })]);
    expect(caloriesOn(DAY)).toBe(200);
  });

  test('is one row after it syncs, before and after a refresh', async () => {
    await confirmOffline();
    online = true;
    await hydrateFoodLog(DAY);
    expect(await flush()).toEqual({ flushed: 1, remaining: 0 });
    expect(itemsOn(DAY).map((it) => it.id)).toEqual([ID(5)]);
    await hydrateFoodLog(DAY);
    expect(itemsOn(DAY).map((it) => [it.id, it.name, it.status])).toEqual([[ID(5), 'Oats', 'confirmed']]);
    expect(caloriesOn(DAY)).toBe(200);
    expect(rows).toHaveLength(1);
  });

  test('stays queued when the replay fails, and lands on the next one', async () => {
    await confirmOffline();
    online = true;
    serverFails = true;
    expect(await flush()).toEqual({ flushed: 0, remaining: 1 });
    expect(itemsOn(DAY)).toHaveLength(1);
    serverFails = false;
    expect(await flush()).toEqual({ flushed: 1, remaining: 0 });
    expect(rows.map((r) => r.status)).toEqual(['confirmed']);
  });

  test('is saved under the scan row\'s day, not the day selected', async () => {
    const id = reviewRow();
    useFoodStore.getState().setSelectedDate(OTHER_DAY);
    await confirmOffline(id);
    online = true;
    await flush();
    expect(rows.map((r) => r.date)).toEqual([DAY]);
    await hydrateFoodLog(OTHER_DAY);
    expect(itemsOn(OTHER_DAY)).toEqual([]);
  });

  test('is rebuilt from the queue after a restart, in place of the server review card', async () => {
    await confirmOffline();
    restart();
    online = true;
    await hydrateFoodLog(DAY);
    expect(itemsOn(DAY)).toEqual([expect.objectContaining({ name: 'Oats', calories: 200, scanSessionId: SESSION, queueKey: expect.any(String) })]);
    expect(itemsOn(DAY)[0].status).toBeUndefined();
    await flush();
    await hydrateFoodLog(DAY);
    expect(itemsOn(DAY).map((it) => [it.id, it.name])).toEqual([[ID(5), 'Oats']]);
  });

  test('a review card that came from the server keeps its row when confirmed, offline or online', async () => {
    rows = [readyOnServer()];
    online = true;
    await hydrateFoodLog(DAY);
    online = false;
    await confirmOffline(ID(5));
    expect(pendingCount()).toBe(1);
    online = true;
    await hydrateFoodLog(DAY);
    expect(itemsOn(DAY).map((it) => [it.id, it.status])).toEqual([[ID(5), 'confirmed']]);
    await flush();
    expect(itemsOn(DAY).map((it) => [it.id, it.status])).toEqual([[ID(5), 'confirmed']]);
    await hydrateFoodLog(DAY);
    expect(itemsOn(DAY)).toHaveLength(1);
  });
});
