// PHASE4_ROWS.md row 31: an edit to a food already on the server that gets no answer
// is queued with the version it was made on, stays on screen, and is sent once. Real
// store, API client and queue; fetch is mocked (foodServerMock.ts), secure-store is
// the in-memory jest mock.
import * as SecureStore from 'expo-secure-store';

import { useToastStore } from '@/components/display/toastStore';
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { deleteFoodItem, editFoodItem, logMeal } from '@/lib/data/mutations';
import { saveScannedItem } from '@/lib/data/scan';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests, __resetMemoryForTests, flush, loadQueue, pendingCount, queuedWrites, rebaseQueued, setQueueAccount } from '@/lib/offline/queue';
import { answerOnce, installFoodServer, PAST_DEADLINE_MS, type FoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const DAY = '2026-11-30';
const EDIT_PATH = '/api/food/logs/{id}';

let server: FoodServer;
/** A new food each test: the app remembers a saved one for the whole session. */
let ID: string;
let tests = 0;
const settle = () => new Promise((r) => setImmediate(r));
const items = () => (useFoodStore.getState().byDate[DAY] ?? []).flatMap((m) => m.items);
const held = () => useFoodStore.getState().heldEdits[ID];
const toast = () => useToastStore.getState().current;
/** Another device saves protein 20. */
const editElsewhere = () => Object.assign(server.rows[0], { protein: 20, version: '9' });

async function editOffline(patch: Parameters<typeof editFoodItem>[1] = { calories: 300 }) {
  server.mode = 'down';
  editFoodItem(ID, patch);
  await settle();
  server.mode = 'ok';
  server.patches.length = 0;
}
/** Edit, and hold the answer until the returned function loses it. */
function editLosingAnswer(patch: Parameters<typeof editFoodItem>[1]): () => void {
  let lose = () => {};
  (globalThis.fetch as unknown as jest.Mock).mockImplementationOnce(
    () => new Promise((_resolve, reject) => (lose = () => reject(new TypeError('Network request failed')))),
  );
  editFoodItem(ID, patch);
  return () => lose();
}
/** Edit, and lose the answer once the server has saved it. */
async function editSavedAnswerLost(patch: Parameters<typeof editFoodItem>[1]) {
  const fetchMock = globalThis.fetch as unknown as jest.Mock;
  const serve = fetchMock.getMockImplementation()!;
  fetchMock.mockImplementationOnce(async (...request: unknown[]) => {
    await serve(...request);
    throw new TypeError('Network request failed');
  });
  editFoodItem(ID, patch);
  await settle();
}
async function replay() {
  await flush();
  await settle();
}
/** Start the app again: the log is read once the queue is. */
async function restart() {
  __resetMemoryForTests();
  useFoodStore.getState().reset();
  await hydrateFoodLog(DAY);
}

beforeEach(async () => {
  await __resetForTests();
  useFoodStore.getState().reset();
  useToastStore.getState().dismiss();
  ID = `22222222-2222-4222-8222-${String(++tests).padStart(12, '0')}`;
  server = installFoodServer();
  server.rows = [
    {
      id: ID,
      user_id: 'u1',
      date: DAY,
      meal_type: 'Lunch',
      food_name: 'Oats',
      brand: null,
      barcode: null,
      quantity: 100,
      unit: 'g',
      calories: 200,
      protein: 10,
      carbs: 30,
      fat: 4,
      fibre: 0,
      source: 'manual',
      created_at: `${DAY}T02:00:00Z`,
      version: '1',
    },
  ];
  await hydrateFoodLog(DAY);
});
afterEach(() => jest.useRealTimers());

describe('an edit with no network', () => {
  test('is queued with the version it was made on, and stays on screen through a refresh', async () => {
    await editOffline();
    expect(queuedWrites(EDIT_PATH)).toEqual([expect.objectContaining({ idempotencyKey: ID, body: { calories: 300 }, version: '1' })]);
    expect(toast()).toBeNull();
    await hydrateFoodLog(DAY);
    expect(items()).toEqual([expect.objectContaining({ calories: 300 })]);
  });

  test('is queued once the request deadline passes with no answer', async () => {
    jest.useFakeTimers();
    server.mode = 'savedThenHangs';
    editFoodItem(ID, { calories: 300 });
    await jest.advanceTimersByTimeAsync(PAST_DEADLINE_MS);
    expect(queuedWrites(EDIT_PATH)).toHaveLength(1);
  });

  test('is sent once by the replay, and the row takes its new version', async () => {
    await editOffline();
    await Promise.all([flush(), flush()]);
    await replay();
    expect(server.patches).toEqual([{ calories: 300, version: '1' }]);
    expect(server.rows[0]).toMatchObject({ calories: 300 });
    expect(items()).toEqual([expect.objectContaining({ calories: 300, version: '1+' })]);
    expect([held(), pendingCount(), toast()]).toEqual([undefined, 0, null]);
  });

  test('keeps its version through a refetch, so the replay cannot overwrite a newer row', async () => {
    await editOffline();
    editElsewhere();
    await hydrateFoodLog(DAY);
    expect(items()[0].version).toBe('9');
    await replay();
    expect(server.patches).toEqual([{ calories: 300, version: '1' }]);
    expect(server.rows[0]).toMatchObject({ calories: 200, protein: 20 });
  });

  test('that meets a 409 stays on screen, is not sent again, and shows the error', async () => {
    await editOffline();
    editElsewhere();
    await replay();
    expect(items()).toEqual([expect.objectContaining({ calories: 300, protein: 20, version: '9' })]);
    expect(held()).toEqual({ calories: 300 });
    expect(toast()).toMatchObject({ message: en.preferences.food.saveFailed, tone: 'error' });
    expect(pendingCount()).toBe(0);
    await replay();
    expect(server.patches).toHaveLength(1);

    editFoodItem(ID, { calories: 310 });
    await settle();
    expect(server.rows[0]).toMatchObject({ calories: 310, protein: 20 });
    expect(held()).toBeUndefined();
  });

  test('that was saved, its answer lost, is not taken for a conflict', async () => {
    jest.useFakeTimers();
    server.mode = 'savedThenHangs';
    editFoodItem(ID, { calories: 300 });
    await jest.advanceTimersByTimeAsync(PAST_DEADLINE_MS);
    server.mode = 'ok';
    await flush();
    await jest.advanceTimersByTimeAsync(0);
    expect(server.rows[0]).toMatchObject({ calories: 300, version: '1+' });
    expect(items()).toEqual([expect.objectContaining({ calories: 300, version: '1+' })]);
    expect([held(), pendingCount(), toast()]).toEqual([undefined, 0, null]);
  });

  test('to a food deleted on the server is dropped with its row, and a message', async () => {
    await editOffline();
    server.rows = [];
    await replay();
    expect(items()).toEqual([]);
    expect([held(), pendingCount()]).toEqual([undefined, 0]);
    expect(toast()).toMatchObject({ message: en.food.noLongerInLogMessage });
  });

  test.each([400, 403, 422])('that is refused with %i on replay is dropped, with a message, and the server row shown', async (status) => {
    await editOffline();
    answerOnce(status);
    await replay();
    expect([held(), pendingCount()]).toEqual([undefined, 0]);
    expect(items()).toEqual([expect.objectContaining({ calories: 200 })]);
    expect(toast()).toMatchObject({ message: en.offlineQueue.discarded_one, tone: 'error' });
  });

  test.each([401, 429, 500])('that meets a %i on replay waits for the next one', async (status) => {
    await editOffline();
    answerOnce(status);
    await replay();
    expect(pendingCount()).toBe(1);
    expect(held()).toEqual({ calories: 300 });
    await replay();
    expect(server.rows[0]).toMatchObject({ calories: 300 });
    expect(pendingCount()).toBe(0);
  });
});

const LATE_MS = 14_000; // just inside the request deadline
const html = { json: async () => JSON.parse('<html>') as unknown };
const UNSURE: [string, object][] = [
  ['a 2xx that is not JSON', { ok: true, status: 200, ...html }],
  ['a 2xx cut off after null', { ok: true, status: 200, json: async () => null }],
  ['a 500', { ok: false, status: 500, json: async () => ({ data: null, error: 'failed' }) }],
  ['a 502 page from a proxy', { ok: false, status: 502, ...html }],
  ['a 408', { ok: false, status: 408, json: async () => ({ data: null, error: 'failed' }) }],
  ['a 429', { ok: false, status: 429, json: async () => ({ data: null, error: 'failed' }) }],
  ['a 503', { ok: false, status: 503, ...html }],
];

describe.each(UNSURE)('an edit answered late by %s', (_label, response) => {
  const wait = (ms = 0) => jest.advanceTimersByTimeAsync(ms);
  /** Edit, and get that answer, with the edit saved by the server or not. */
  async function editUnsure(patch: Parameters<typeof editFoodItem>[1], isSaved: boolean) {
    const fetchMock = globalThis.fetch as unknown as jest.Mock;
    const serve = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementationOnce(async (...request: unknown[]) => {
      if (isSaved) await serve(...request);
      await new Promise((r) => setTimeout(r, LATE_MS));
      return response;
    });
    editFoodItem(ID, patch);
    await wait(LATE_MS);
    server.patches.length = 0;
  }
  async function replayNow() {
    await flush();
    await wait();
  }

  beforeEach(() => jest.useFakeTimers());

  test('is queued under its key and version, for the account that made it, and stays on screen', async () => {
    await setQueueAccount('user-a');
    await editUnsure({ calories: 300 }, false);
    expect(queuedWrites(EDIT_PATH)).toEqual([
      expect.objectContaining({ idempotencyKey: ID, account: 'user-a', body: { calories: 300 }, version: '1' }),
    ]);
    await hydrateFoodLog(DAY);
    expect(items()).toEqual([expect.objectContaining({ calories: 300 })]);
    expect(toast()).toBeNull();
  });

  test.each([false, true])('lands by its replay (saved the first time: %s)', async (isSaved) => {
    await editUnsure({ calories: 300 }, isSaved);
    await replayNow();
    expect(server.patches).toEqual([{ calories: 300, version: '1' }]);
    expect(server.rows[0]).toMatchObject({ calories: 300, version: '1+' });
    expect([held(), pendingCount(), toast()]).toEqual([undefined, 0, null]);
  });

  test.each([false, true])('does not conflict with the next edit, after its replay (saved the first time: %s)', async (isSaved) => {
    await editUnsure({ calories: 300 }, isSaved);
    await replayNow();
    editFoodItem(ID, { name: 'Big oats' });
    await wait();
    expect(server.rows[0]).toMatchObject({ calories: 300, food_name: 'Big oats', version: '1++' });
    expect([held(), pendingCount(), toast()]).toEqual([undefined, 0, null]);
  });

  test('does not conflict with an edit made before its replay', async () => {
    await editUnsure({ calories: 300 }, true);
    editFoodItem(ID, { name: 'Big oats' });
    await wait();
    expect(server.rows[0]).toMatchObject({ calories: 300, food_name: 'Big oats', version: '1++' });
    expect([held(), pendingCount(), toast()]).toEqual([undefined, 0, null]);
  });

  test('still conflicts with a change made elsewhere', async () => {
    await editUnsure({ calories: 300 }, true);
    editElsewhere();
    await replayNow();
    expect(server.rows[0]).toMatchObject({ protein: 20, version: '9' });
    expect(server.patches).toHaveLength(1);
    expect(pendingCount()).toBe(0);
  });

  test('survives a restart', async () => {
    await editUnsure({ calories: 300 }, true);
    await restart();
    expect(held()).toEqual({ calories: 300 });
    await replayNow();
    expect(server.rows[0]).toMatchObject({ calories: 300 });
    expect([held(), pendingCount(), toast()]).toEqual([undefined, 0, null]);
  });

  test('is sent by no other account', async () => {
    await setQueueAccount('user-a');
    await editUnsure({ calories: 300 }, false);
    await resetAllStores();
    await setQueueAccount('user-b');
    await replayNow();
    expect(server.patches).toEqual([]);
    await setQueueAccount('user-a');
    expect(pendingCount()).toBe(0);
  });

  test('while signed out waits for the same account', async () => {
    await setQueueAccount('user-a');
    const answered = editUnsure({ calories: 300 }, false);
    await resetAllStores();
    await setQueueAccount(null);
    await answered;
    expect(pendingCount()).toBe(0);
    await setQueueAccount('user-a');
    await replayNow();
    expect(server.patches).toEqual([{ calories: 300, version: '1' }]);
  });

  test('after another account signed in is dropped', async () => {
    await setQueueAccount('user-a');
    const answered = editUnsure({ calories: 300 }, false);
    await resetAllStores();
    await setQueueAccount('user-b');
    await answered;
    await setQueueAccount('user-a');
    expect(pendingCount()).toBe(0);
  });
});

test('an edit the server keeps failing does not hold up the writes behind it', async () => {
  const fetchMock = globalThis.fetch as unknown as jest.Mock;
  const serve = fetchMock.getMockImplementation()!;
  fetchMock.mockImplementation(async (url: string, init: RequestInit) =>
    init.method === 'PATCH' ? { ok: false, status: 500, ...html } : serve(url, init),
  );
  editFoodItem(ID, { calories: 300 });
  await settle();
  server.mode = 'down';
  logMeal('Lunch', { name: 'Soup', quantityG: 100, calories: 90, protein: 3, carbs: 12, fat: 2 }, 'manual', false, DAY);
  await settle();
  server.mode = 'ok';
  expect(pendingCount()).toBe(2);
  server.posts.length = 0;
  await replay();
  expect(server.posts).toHaveLength(1);
  expect(queuedWrites(EDIT_PATH).map((m) => m.body)).toEqual([{ calories: 300 }]);
  expect(pendingCount()).toBe(1);
});

describe('a food opened around its replay', () => {
  const wait = (ms = 0) => jest.advanceTimersByTimeAsync(ms);
  const isPatch = (init: RequestInit) => init.method === 'PATCH';
  const isList = (init: RequestInit, url: string) => init.method === 'GET' && !url.endsWith(ID);

  /** The server takes the next request of this kind at once, and its answer is late, or lost. */
  function answerLate(isIt: (init: RequestInit, url: string) => boolean, { lost = false } = {}) {
    const fetchMock = globalThis.fetch as unknown as jest.Mock;
    const serve = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementation(async (url: string, init: RequestInit) => {
      if (!isIt(init, url)) return serve(url, init);
      fetchMock.mockImplementation(serve);
      const answer: unknown = await serve(url, init);
      await new Promise((r) => setTimeout(r, LATE_MS));
      if (lost) throw new TypeError('Network request failed');
      return answer;
    });
  }
  /** Open the sheet on the row as it is now. Saving sends every field it shows. */
  function openSheet() {
    const [{ name, quantityG, calories, protein, carbs, fat, version }] = items();
    return async (changes: { calories?: number; name?: string }) => {
      editFoodItem(ID, { name, quantityG, calories, protein, carbs, fat, ...changes }, undefined, version);
      await wait();
    };
  }
  function closeApp() {
    __resetMemoryForTests();
    useFoodStore.getState().reset();
  }
  const expectBothLanded = () => {
    expect(server.rows[0]).toMatchObject({ calories: 300, food_name: 'Big oats' });
    expect(items()).toEqual([expect.objectContaining({ calories: 300, name: 'Big oats', version: server.rows[0].version })]);
    expect([held(), pendingCount(), toast()]).toEqual([undefined, 0, null]);
  };

  beforeEach(async () => {
    await editOffline();
    jest.useFakeTimers();
  });

  test.each([false, true])('an edit made while the replay is out is sent after it (answer lost: %s)', async (lost) => {
    const save = openSheet();
    answerLate(isPatch, { lost });
    const replaying = flush();
    await wait();
    await save({ name: 'Big oats' });
    expect(server.patches).toHaveLength(1);
    await wait(LATE_MS);
    await replaying;
    await flush();
    expectBothLanded();
  });

  test('a sheet opened before a lost replay is found saved still saves', async () => {
    answerLate(isPatch, { lost: true });
    const replaying = flush();
    await wait(LATE_MS);
    await replaying;
    const save = openSheet();
    await flush(); // refused for its own save, and recognised
    await wait();
    expect([held(), pendingCount(), toast()]).toEqual([undefined, 0, null]);
    await save({ name: 'Big oats' });
    expectBothLanded();
  });

  test('a lost replay found saved gives the row its version though the refetch fails', async () => {
    answerLate(isPatch, { lost: true });
    const replaying = flush();
    await wait(LATE_MS);
    await replaying;
    const fetchMock = globalThis.fetch as unknown as jest.Mock;
    const serve = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementation(async (url: string, init: RequestInit) => {
      if (isList(init, url)) throw new TypeError('Network request failed');
      return serve(url, init);
    });
    await flush();
    await wait(LATE_MS);
    editFoodItem(ID, { name: 'Big oats' });
    await wait();
    expectBothLanded();
  });

  describe('when the replay goes out before the food is on screen', () => {
    const forgetTries = () => loadQueue().then(() => rebaseQueued(ID, { tries: [] }));
    beforeEach(closeApp);

    test.each([false, true])('the next edit is not a conflict (opened before the answer: %s)', async (isEarly) => {
      // As an edit kept after a sign-out: nothing is known of its earlier tries.
      await forgetTries();
      answerLate(isPatch, { lost: true });
      const replaying = flush();
      await wait();
      if (isEarly) await hydrateFoodLog(DAY);
      await wait(LATE_MS);
      await replaying;
      if (!isEarly) await hydrateFoodLog(DAY);
      await openSheet()({ name: 'Big oats' });
      expectBothLanded();
    });

    test('nothing is sent when the user signs out while the row is read, and it waits for them', async () => {
      await setQueueAccount('user-a');
      await hydrateFoodLog(DAY);
      server.mode = 'down';
      editFoodItem(ID, { calories: 300 });
      await wait();
      server.mode = 'ok';
      server.patches.length = 0;
      closeApp();
      answerLate((init, url) => init.method === 'GET' && url.endsWith(ID));
      const replaying = flush();
      await wait();
      await resetAllStores();
      await setQueueAccount(null);
      await wait(LATE_MS);
      await replaying;
      expect(server.patches).toEqual([]);
      await setQueueAccount('user-a');
      await flush();
      expect(server.patches).toEqual([{ calories: 300, version: '1' }]);
    });

    test('a change made elsewhere is still a conflict', async () => {
      await forgetTries();
      answerLate(isPatch, { lost: true });
      const replaying = flush();
      await wait(LATE_MS);
      await replaying;
      editElsewhere();
      await hydrateFoodLog(DAY);
      await openSheet()({ name: 'Big oats' });
      expect(server.rows[0]).toMatchObject({ food_name: 'Oats', protein: 20, version: '9' });
      expect(toast()).toMatchObject({ message: en.preferences.food.saveFailed, tone: 'error' });
    });
  });

  test.each([false, true])('a refresh from before the replay does not bring the old value back (after a restart: %s)', async (isRestart) => {
    if (isRestart) closeApp();
    answerLate(isList);
    const refreshing = hydrateFoodLog(DAY);
    await wait();
    await flush();
    await wait(LATE_MS);
    await refreshing;
    expect(items()).toEqual([expect.objectContaining({ calories: 300, version: '1+' })]);
    await openSheet()({ name: 'Big oats' });
    expectBothLanded();
  });

  test('a sheet opened before a change made elsewhere is still a conflict after the replay', async () => {
    answerLate(isPatch, { lost: true });
    const replaying = flush();
    await wait(LATE_MS);
    await replaying;
    const save = openSheet();
    editElsewhere();
    await flush();
    await wait();
    await save({ name: 'Big oats' });
    expect(server.rows[0]).toMatchObject({ food_name: 'Oats', protein: 20, version: '9' });
    expect(toast()).toMatchObject({ message: en.preferences.food.saveFailed, tone: 'error' });
  });
});

describe('several edits to one row', () => {
  test('made offline share one queued write and land together', async () => {
    await editOffline();
    await editOffline({ name: 'Big oats' });
    await editOffline({ calories: 320 });
    expect(queuedWrites(EDIT_PATH).map((m) => m.body)).toEqual([{ calories: 320, food_name: 'Big oats' }]);
    await replay();
    expect(server.patches).toEqual([{ calories: 320, food_name: 'Big oats', version: '1' }]);
    expect(server.rows[0]).toMatchObject({ calories: 320, food_name: 'Big oats' });
  });

  test('one made while the replay is on the wire is sent after it, on the version it brought', async () => {
    await editOffline();
    const fetchMock = globalThis.fetch as unknown as jest.Mock;
    const serve = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementationOnce(async (...request: unknown[]) => {
      const patched: unknown = await serve(...request);
      editFoodItem(ID, { name: 'Big oats' });
      return patched;
    });
    await replay();
    expect(server.patches).toEqual([
      { calories: 300, version: '1' },
      { food_name: 'Big oats', calories: 300, version: '1+' },
    ]);
    expect(server.rows[0]).toMatchObject({ calories: 300, food_name: 'Big oats' });
    expect([held(), pendingCount(), toast()]).toEqual([undefined, 0, null]);
  });

  test('one made back online sends the queued edit too, and the replay has nothing left', async () => {
    await editOffline();
    editFoodItem(ID, { name: 'Big oats' });
    await settle();
    expect(pendingCount()).toBe(0);
    await replay();
    expect(server.patches).toEqual([{ calories: 300, food_name: 'Big oats', version: '1' }]);
  });

  test('a replay that meets a save on the wire waits for it, and keeps the edit when it gets no answer', async () => {
    await editOffline();
    const lose = editLosingAnswer({ name: 'Big oats' });
    await settle();
    const replaying = flush();
    await settle();
    lose();
    await replaying;
    expect(server.patches).toEqual([]);
    expect(queuedWrites(EDIT_PATH).map((m) => m.body)).toEqual([{ calories: 300, food_name: 'Big oats' }]);
  });

  test('a save back online that meets a 409 leaves nothing for the replay', async () => {
    await editOffline();
    editElsewhere();
    editFoodItem(ID, { name: 'Big oats' });
    await settle();
    expect(toast()).toMatchObject({ message: en.preferences.food.saveFailed });
    expect(held()).toEqual({ calories: 300, food_name: 'Big oats' });
    await replay();
    expect(server.patches).toHaveLength(1);
  });
});

describe('an edit saved with its answer lost, then another edit', () => {
  beforeEach(async () => {
    await editSavedAnswerLost({ calories: 300 });
    server.patches.length = 0;
  });

  test('is not a conflict with itself: the edits are sent again, once, on the version it was saved as', async () => {
    editFoodItem(ID, { name: 'Big oats' });
    await settle();
    expect(server.patches).toEqual([
      { calories: 300, food_name: 'Big oats', version: '1' },
      { calories: 300, food_name: 'Big oats', version: '1+' },
    ]);
    expect(server.rows[0]).toMatchObject({ calories: 300, food_name: 'Big oats', version: '1++' });
    expect(items()).toEqual([expect.objectContaining({ calories: 300, name: 'Big oats', version: '1++' })]);
    expect([held(), pendingCount(), toast()]).toEqual([undefined, 0, null]);
  });

  test('is not a conflict when the second answer is lost too', async () => {
    const fetchMock = globalThis.fetch as unknown as jest.Mock;
    const serve = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementation(async (url: string, init: RequestInit) => {
      const served: unknown = await serve(url, init);
      if (init.method === 'PATCH' && server.patches.length === 2) throw new TypeError('Network request failed');
      return served;
    });
    editFoodItem(ID, { name: 'Big oats' });
    await settle();
    expect(pendingCount()).toBe(1);

    editFoodItem(ID, { protein: 12 });
    await settle();
    expect(server.rows[0]).toMatchObject({ calories: 300, food_name: 'Big oats', protein: 12 });
    expect([held(), pendingCount(), toast()]).toEqual([undefined, 0, null]);
  });

  test('is not a conflict after a refetch that brought the saved row', async () => {
    await hydrateFoodLog(DAY);
    editFoodItem(ID, { name: 'Big oats' }, 'Dinner', '1');
    await settle();
    expect(server.rows[0]).toMatchObject({ calories: 300, food_name: 'Big oats', meal_type: 'Dinner' });
    expect([held(), pendingCount(), toast()]).toEqual([undefined, 0, null]);
  });

  test.each([
    ['another field', () => Object.assign(server.rows[0], { protein: 20, version: '9' })],
    ['the same field', () => Object.assign(server.rows[0], { calories: 250, version: '9' })],
    ['the day', () => Object.assign(server.rows[0], { date: '2026-11-29', version: '9' })],
  ])('is a conflict when another device changed %s', async (_name, change) => {
    change();
    const changed = { ...server.rows[0] };
    editFoodItem(ID, { name: 'Big oats' });
    await settle();
    expect(server.patches).toHaveLength(1);
    expect(server.rows[0]).toEqual(changed);
    expect(held()).toEqual({ calories: 300, food_name: 'Big oats' });
    expect(toast()).toMatchObject({ message: en.preferences.food.saveFailed, tone: 'error' });
    expect(pendingCount()).toBe(0);
  });

  test('is a conflict when another device changes the row before the second send', async () => {
    const fetchMock = globalThis.fetch as unknown as jest.Mock;
    const serve = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementation(async (url: string, init: RequestInit) => {
      const served: unknown = await serve(url, init);
      if (init.method === 'GET' && url.endsWith(ID)) editElsewhere();
      return served;
    });
    editFoodItem(ID, { name: 'Big oats' });
    await settle();
    expect(server.patches.map((p) => p.version)).toEqual(['1', '1+']);
    expect(server.rows[0]).toMatchObject({ food_name: 'Oats', protein: 20 });
    expect(toast()).toMatchObject({ message: en.preferences.food.saveFailed });
    expect(pendingCount()).toBe(0);
  });

  test.each([
    ['gets no answer', async () => Promise.reject(new TypeError('Network request failed'))],
    ['is refused', async () => ({ ok: false, status: 503, json: async () => ({ data: null, error: 'failed' }) })],
  ])('stays queued when the row read after the 409 %s, and lands on the next replay', async (_name, fail) => {
    jest.useFakeTimers();
    const fetchMock = globalThis.fetch as unknown as jest.Mock;
    const serve = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementation((url: string, init: RequestInit) => (init.method === 'GET' ? fail() : serve(url, init)));
    editFoodItem(ID, { name: 'Big oats' });
    await jest.advanceTimersByTimeAsync(PAST_DEADLINE_MS);
    expect(queuedWrites(EDIT_PATH).map((m) => m.body)).toEqual([{ calories: 300, food_name: 'Big oats' }]);
    expect(held()).toEqual({ calories: 300, food_name: 'Big oats' });
    expect(toast()).toBeNull();

    const replaying = flush();
    await jest.advanceTimersByTimeAsync(PAST_DEADLINE_MS);
    await replaying;
    expect(pendingCount()).toBe(1);

    fetchMock.mockImplementation(serve);
    await flush();
    expect(server.rows[0]).toMatchObject({ calories: 300, food_name: 'Big oats' });
    expect([held(), pendingCount(), toast()]).toEqual([undefined, 0, null]);
  });

  test('keeps both edits through a restart, and they land', async () => {
    await editOffline({ name: 'Big oats' });
    await restart();
    expect(items()).toEqual([expect.objectContaining({ calories: 300, name: 'Big oats' })]);
    await replay();
    expect(server.rows[0]).toMatchObject({ calories: 300, food_name: 'Big oats' });
    expect([held(), pendingCount(), toast()]).toEqual([undefined, 0, null]);
  });

  test('keeps both edits through a restart and a read that fails after the 409', async () => {
    await editOffline({ name: 'Big oats' });
    await restart();
    const fetchMock = globalThis.fetch as unknown as jest.Mock;
    const serve = fetchMock.getMockImplementation()!;
    jest.useFakeTimers();
    fetchMock.mockImplementation(async (url: string, init: RequestInit) => {
      if (init.method === 'GET') throw new TypeError('Network request failed');
      return serve(url, init);
    });
    const replaying = flush();
    await jest.advanceTimersByTimeAsync(PAST_DEADLINE_MS);
    await replaying;
    fetchMock.mockImplementation(serve);
    await restart();
    expect(items()).toEqual([expect.objectContaining({ calories: 300, name: 'Big oats' })]);
  });
});

test('an edit saved with its answer lost at sign-out is not a conflict with the next one of the same account', async () => {
  await setQueueAccount('user-a');
  const fetchMock = globalThis.fetch as unknown as jest.Mock;
  const serve = fetchMock.getMockImplementation()!;
  let lose = () => {};
  fetchMock.mockImplementationOnce(async (...request: unknown[]) => {
    await serve(...request);
    return new Promise((_resolve, reject) => (lose = () => reject(new TypeError('Network request failed'))));
  });
  editFoodItem(ID, { calories: 300 });
  await settle();
  await resetAllStores();
  await setQueueAccount(null);
  lose();
  await settle();
  await setQueueAccount('user-a');
  await hydrateFoodLog(DAY);
  editFoodItem(ID, { name: 'Big oats' });
  await settle();
  expect(server.rows[0]).toMatchObject({ calories: 300, food_name: 'Big oats' });
  expect([held(), pendingCount(), toast()]).toEqual([undefined, 0, null]);
});

test.each([400, 403, 422])('a %i is not queued', async (status) => {
  answerOnce(status);
  editFoodItem(ID, { calories: 300 });
  await settle();
  expect([held(), pendingCount(), toast()]).toEqual([undefined, 0, null]);
});

test('a readable 2xx that carries an error is not queued', async () => {
  (globalThis.fetch as unknown as jest.Mock).mockImplementationOnce(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ data: null, error: 'failed' }),
  }));
  editFoodItem(ID, { calories: 300 });
  await settle();
  expect([held(), pendingCount(), toast()]).toEqual([undefined, 0, null]);
});

test('an edit that meets an expired session is sent once the same account is back', async () => {
  await setQueueAccount('user-a');
  answerOnce(401);
  editFoodItem(ID, { calories: 300 });
  await settle();
  expect(pendingCount()).toBe(1);
  await resetAllStores({ keepOnboarding: true });
  await setQueueAccount(null);
  await setQueueAccount('user-a');
  await replay();
  expect(server.patches).toEqual([{ calories: 300, version: '1' }]);
  expect(pendingCount()).toBe(0);
});

test('it survives a restart: shown over the server row, and replayed once', async () => {
  await editOffline();
  await restart();
  expect(items()).toEqual([expect.objectContaining({ calories: 300 })]);
  await replay();
  expect(server.patches).toEqual([{ calories: 300, version: '1' }]);
  expect([held(), pendingCount()]).toEqual([undefined, 0]);
});

test('one the Keychain could not read at launch lands with the edits made since', async () => {
  await editOffline({ calories: 300 });
  const read = jest.spyOn(SecureStore, 'getItemAsync').mockRejectedValue(new Error('keychain'));
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  await restart();
  await editOffline({ protein: 12 });
  read.mockRestore();
  warn.mockRestore();

  await editOffline({ fat: 5 });
  expect(queuedWrites(EDIT_PATH).map((m) => m.body)).toEqual([expect.objectContaining({ protein: 12, fat: 5 })]);
  await replay();
  editFoodItem(ID, { name: 'Big oats' });
  await settle();
  expect(server.rows[0]).toMatchObject({ calories: 300, protein: 12, fat: 5, food_name: 'Big oats' });
  expect([held(), pendingCount(), toast()?.message]).toEqual([undefined, 0, en.offlineQueue.notPersisted]);
});

test('one read late is sent by the next edit of its food', async () => {
  await editOffline({ calories: 300 });
  const read = jest.spyOn(SecureStore, 'getItemAsync').mockRejectedValue(new Error('keychain'));
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  await restart();
  await editOffline({ protein: 12 });
  read.mockRestore();
  warn.mockRestore();
  await loadQueue();

  editFoodItem(ID, { fat: 5 });
  await settle();
  expect(server.rows[0]).toMatchObject({ calories: 300, protein: 12, fat: 5 });
  expect([held(), pendingCount()]).toEqual([undefined, 0]);
});

test('it is replayed after a restart before any log is read', async () => {
  await editOffline();
  __resetMemoryForTests();
  useFoodStore.getState().reset();
  await replay();
  expect(server.patches).toEqual([{ calories: 300, version: '1' }]);
  expect(server.rows[0]).toMatchObject({ calories: 300 });
});

describe('after a sign-out', () => {
  beforeEach(async () => {
    await setQueueAccount('user-a');
    await editOffline();
    await resetAllStores();
    await setQueueAccount(null);
  });

  test('it waits, unsent, and is sent once when the same account is back', async () => {
    await replay();
    expect([pendingCount(), held()]).toEqual([0, undefined]);
    expect(server.patches).toEqual([]);
    await setQueueAccount('user-a');
    await replay();
    await replay();
    expect(server.patches).toEqual([{ calories: 300, version: '1' }]);
  });

  test('another account never sends it', async () => {
    await setQueueAccount('user-b');
    await replay();
    expect([pendingCount(), held()]).toEqual([0, undefined]);
    expect(server.patches).toEqual([]);
  });
});

test('an edit still on the wire at sign-out is not queued for the next account', async () => {
  const lose = editLosingAnswer({ calories: 300 });
  await settle();
  await resetAllStores();
  lose();
  await settle();
  expect(pendingCount()).toBe(0);
});

test('deleting the food drops its queued edit', async () => {
  await editOffline();
  deleteFoodItem(ID);
  await settle();
  expect(pendingCount()).toBe(0);
  await replay();
  expect(server.patches).toEqual([]);
});

test('saving a scan drops the queued edit its confirm carries', async () => {
  useFoodStore.getState().updateScannedItem(ID, { status: 'ready', scanSessionId: 's1', estimatedWeightG: 100 });
  await editOffline({ quantityG: 150 });
  saveScannedItem(ID);
  await settle();
  expect(queuedWrites(EDIT_PATH)).toEqual([]);
  expect(server.posts).toEqual([expect.objectContaining({ path: '/api/scan/confirm', body: expect.objectContaining({ quantity: 150 }) })]);
});
