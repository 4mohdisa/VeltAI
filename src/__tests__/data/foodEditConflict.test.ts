// PHASE4_ROWS.md row 25: an edit the server refuses with 409, because the row
// changed since it was read, stays on screen over the refetched row and says so. One
// refused with 404, because the food was deleted, is dropped with its row (row 31).
// Real store; fetch is mocked.
import { useToastStore } from '@/components/display/toastStore';
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { deleteFoodItem, editFoodItem, logMeal, saveFoodLog } from '@/lib/data/mutations';
import { saveScannedItem } from '@/lib/data/scan';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests, __resetMemoryForTests, flush, pendingCount } from '@/lib/offline/queue';
import { answerOnce, installFoodServer, type FoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const OATS = { name: 'Oats', quantityG: 80, calories: 200, protein: 10, carbs: 30, fat: 4 };
const DAY = '2026-11-30';
const ID = '11111111-1111-4111-8111-111111111111';

let server: FoodServer;
const settle = () => new Promise((r) => setImmediate(r));
const meals = () => useFoodStore.getState().byDate[DAY] ?? [];
const items = () => meals().flatMap((m) => m.items);
const toast = () => useToastStore.getState().current;
/** Another device saves protein 20. */
const editElsewhere = () => Object.assign(server.rows[0], { protein: 20, version: '2' });

/** The next request is a create, answered with this row. */
const createAnswers = (row: { id: string; version?: string; calories?: number }) =>
  (globalThis.fetch as unknown as jest.Mock).mockImplementationOnce(async () => ({
    ok: true,
    status: 201,
    json: async () => ({ data: row, error: null }),
  }));

beforeEach(async () => {
  await __resetForTests();
  useFoodStore.getState().reset();
  useToastStore.getState().dismiss();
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

test('a conflict keeps the edit on screen, refetches the rest of the row and shows an error', async () => {
  editElsewhere();
  answerOnce(409);
  editFoodItem(ID, { calories: 300 }, 'Dinner');
  await settle();

  expect(items()).toEqual([expect.objectContaining({ id: ID, calories: 300, protein: 20 })]);
  expect(meals().map((m) => [m.slot, m.calories])).toEqual([['Dinner', 300]]);
  expect(toast()).toMatchObject({ message: en.preferences.food.saveFailed, tone: 'error' });

  await hydrateFoodLog(DAY);
  expect(items()).toEqual([expect.objectContaining({ calories: 300, protein: 20 })]);
  expect(server.rows[0]).toMatchObject({ calories: 200, meal_type: 'Lunch' });
});

test('an edit carries the version it was made on, and a stale one is refused', async () => {
  editElsewhere();
  editFoodItem(ID, { calories: 300 });
  await settle();
  expect(server.patches).toEqual([{ calories: 300, version: '1' }]);
  expect(server.rows[0]).toMatchObject({ calories: 200, protein: 20 });
  expect(items()).toEqual([expect.objectContaining({ calories: 300, protein: 20 })]);
});

test('saving again sends the held edit with the new version and lands it', async () => {
  editElsewhere();
  editFoodItem(ID, { calories: 300 });
  await settle();
  editFoodItem(ID, { name: 'Big oats' });
  await settle();

  expect(server.rows[0]).toMatchObject({ food_name: 'Big oats', calories: 300, protein: 20 });
  Object.assign(server.rows[0], { calories: 350 });
  await hydrateFoodLog(DAY);
  expect(items()).toEqual([expect.objectContaining({ calories: 350 })]);
});

test('two edits in a row both land without a conflict', async () => {
  editFoodItem(ID, { calories: 300 });
  editFoodItem(ID, { calories: 320, name: 'Big oats' });
  await settle();
  expect(server.rows[0]).toMatchObject({ food_name: 'Big oats', calories: 320 });
  expect(toast()).toBeNull();
});

test('an edit made while a conflicting one is on the wire stays on screen too', async () => {
  editElsewhere();
  editFoodItem(ID, { calories: 300 });
  editFoodItem(ID, { name: 'Big oats' });
  await settle();
  expect(items()).toEqual([expect.objectContaining({ name: 'Big oats', calories: 300, protein: 20 })]);
  expect(server.patches).toHaveLength(1);
});

test('a refresh while the edit is on the wire does not hide it', async () => {
  let release = () => {};
  (globalThis.fetch as unknown as jest.Mock).mockImplementationOnce(
    () => new Promise((_resolve, reject) => (release = () => reject(new TypeError('Network request failed')))),
  );
  editFoodItem(ID, { calories: 300 });
  await hydrateFoodLog(DAY);
  expect(items()).toEqual([expect.objectContaining({ calories: 300 })]);
  release();
  await settle();
});

test('a failed refetch leaves the edit on screen', async () => {
  answerOnce(409);
  answerOnce(400);
  editFoodItem(ID, { calories: 300 });
  await settle();
  expect(items()).toEqual([expect.objectContaining({ calories: 300 })]);
});

test('any other failure keeps its behaviour: no toast, and a refresh shows the server row', async () => {
  answerOnce(500);
  editFoodItem(ID, { calories: 300 });
  await settle();
  expect(toast()).toBeNull();
  await hydrateFoodLog(DAY);
  expect(items()).toEqual([expect.objectContaining({ calories: 200 })]);
});

test('a food deleted before the conflict arrives stays deleted, with no toast', async () => {
  answerOnce(409);
  editFoodItem(ID, { calories: 300 });
  useFoodStore.getState().deleteFoodItem(ID);
  await settle();
  expect(items()).toEqual([]);
  expect(toast()).toBeNull();
});

describe('the first edit of a new food carries the version its create answered with', () => {
  const log = () => void logMeal('Lunch', OATS, 'manual', false, DAY);
  const logOffline = async () => {
    server.mode = 'down';
    log();
    await settle();
  };
  const land = async () => {
    createAnswers({ id: ID, version: '1' });
    server.mode = 'ok';
    await flush();
  };
  beforeEach(() => useFoodStore.getState().reset());

  test.each<[string, () => Promise<unknown>]>([
    [
      'a log',
      async () => {
        createAnswers({ id: ID, version: '1' });
        log();
        await settle();
      },
    ],
    [
      'a quick add or label scan',
      () => {
        createAnswers({ id: ID, version: '1' });
        return saveFoodLog('Lunch', OATS, { date: DAY, food_name: 'Oats', calories: 200 });
      },
    ],
    [
      'a queued log',
      async () => {
        await logOffline();
        await land();
      },
    ],
    [
      'a queued log after a restart',
      async () => {
        await logOffline();
        useFoodStore.getState().reset();
        __resetMemoryForTests();
        const { rows } = server;
        server.rows = [];
        await hydrateFoodLog(DAY);
        server.rows = rows;
        await land();
      },
    ],
  ])('%s', async (_case, save) => {
    await save();
    expect(items()).toEqual([expect.objectContaining({ id: ID, version: '1' })]);
    editElsewhere();
    editFoodItem(ID, { calories: 300 });
    await settle();

    expect(server.patches).toEqual([{ calories: 300, version: '1' }]);
    expect(server.rows[0]).toMatchObject({ calories: 200, protein: 20 });
    expect(toast()).toMatchObject({ message: en.preferences.food.saveFailed, tone: 'error' });
  });

  test('an edit made before the create answers waits for it', async () => {
    createAnswers({ id: ID, version: '1' });
    const localId = logMeal('Lunch', OATS, 'manual', false, DAY);
    editFoodItem(localId, { calories: 300 });
    await settle();
    expect(server.patches).toEqual([{ calories: 300, version: '1' }]);
    expect(server.rows[0]).toMatchObject({ calories: 300 });
  });
});

describe('a food deleted on the server', () => {
  const patches = () => server.patches.length;
  const expectGone = () => {
    expect(items()).toEqual([]);
    expect(useFoodStore.getState().heldEdits[ID]).toBeUndefined();
    expect(pendingCount()).toBe(0);
  };
  beforeEach(() => void (server.rows = []));

  test('drops the edit and the row, queues nothing and says so once', async () => {
    const shown = jest.fn();
    const unsubscribe = useToastStore.subscribe(shown);
    editFoodItem(ID, { calories: 300 });
    editFoodItem(ID, { name: 'Big oats' }); // while the first is on the wire
    await settle();
    unsubscribe();

    expectGone();
    expect(shown).toHaveBeenCalledTimes(1);
    expect(toast()).toMatchObject({ message: en.food.noLongerInLogMessage, tone: 'error' });

    await flush();
    await hydrateFoodLog(DAY);
    expectGone();
    expect(patches()).toBe(1);
  });

  test('an edit held after a conflict is dropped the same way', async () => {
    answerOnce(409);
    answerOnce(400); // the refetch fails, so the row and its edit stay
    editFoodItem(ID, { calories: 300 });
    await settle();
    editFoodItem(ID, { name: 'Big oats' });
    await settle();
    expectGone();
    expect(toast()).toMatchObject({ message: en.food.noLongerInLogMessage });
  });

  test('saving a sheet still open on it says so again', async () => {
    editFoodItem(ID, { calories: 300 });
    await settle();
    useToastStore.getState().dismiss();
    editFoodItem(ID, { calories: 320 });
    await settle();
    expectGone();
    expect(toast()).toMatchObject({ message: en.food.noLongerInLogMessage });
  });

  test.each([
    ['deletes it', () => deleteFoodItem(ID)],
    ['signs out', () => resetAllStores()],
  ])('shows no toast when the user %s before the answer', async (_case, leave) => {
    editFoodItem(ID, { calories: 300 });
    await leave();
    await settle();
    expect(toast()).toBeNull();
    expect(useFoodStore.getState().heldEdits[ID]).toBeUndefined();
  });

  test('an edit of a queued log drops its row when the food is gone once it lands', async () => {
    useFoodStore.getState().reset();
    server.mode = 'down';
    const id = logMeal('Lunch', OATS, 'manual', false, DAY);
    await settle();
    editFoodItem(id, { calories: 300 });
    await settle();
    expect(pendingCount()).toBe(1);

    // The replay answers with the row an earlier attempt stored, without the edit.
    createAnswers({ id: ID, calories: 200 });
    server.mode = 'ok';
    await flush();
    await settle();
    expect(server.patches).toEqual([{ calories: 300 }]);
    expectGone();
    expect(toast()).toMatchObject({ message: en.food.noLongerInLogMessage });
  });
});

test('sign-out drops a held edit', async () => {
  answerOnce(409);
  editFoodItem(ID, { calories: 300 });
  await settle();
  await resetAllStores();
  expect(useFoodStore.getState().heldEdits).toEqual({});
});

test('a saved scan drops the version its confirm makes stale', async () => {
  useFoodStore.getState().updateScannedItem(ID, { status: 'ready', estimatedWeightG: 100 });
  saveScannedItem(ID);
  expect(items()).toEqual([expect.objectContaining({ status: 'confirmed', version: undefined })]);
  await settle();
});

describe('the first edit of a saved scan', () => {
  const ready = { status: 'ready', scanSessionId: 's1', estimatedWeightG: 100 } as const;
  /** A review card read from the server, under its row's id. */
  const serverCard = () => {
    useFoodStore.getState().updateScannedItem(ID, ready);
    return ID;
  };
  /** A review card made in this session, under a local id. */
  const localCard = () => {
    useFoodStore.getState().reset();
    const id = logMeal('Lunch', { ...OATS, quantityG: 100 }, 'photo', true, DAY);
    useFoodStore.getState().updateScannedItem(id, ready);
    return id;
  };
  const saveThenEdit = async (id: string, version?: string) => {
    Object.assign(server.rows[0], { version: '2' });
    createAnswers({ id: ID, version });
    saveScannedItem(id);
    await settle();
    expect(items()).toEqual([expect.objectContaining({ id: ID, version })]);
    editFoodItem(id, { calories: 300 });
    await settle();
    expect(server.rows[0]).toMatchObject({ calories: 300 });
    expect(toast()).toBeNull();
  };

  const cards: [string, () => string][] = [
    ['server', serverCard],
    ['local', localCard],
  ];

  test.each(cards)('carries the version its confirm answered with: a %s card', async (_case, card) => {
    await saveThenEdit(card(), '2');
    expect(server.patches).toEqual([{ calories: 300, version: '2' }]);
  });

  test.each(cards)('carries none when the answer has none (an older backend): a %s card', async (_case, card) => {
    await saveThenEdit(card());
    expect(server.patches).toEqual([{ calories: 300 }]);
  });

  test('is refused once the row has changed elsewhere', async () => {
    const id = serverCard();
    createAnswers({ id: ID, version: '1' });
    saveScannedItem(id);
    await settle();
    editElsewhere();
    editFoodItem(id, { calories: 300 });
    await settle();
    expect(server.rows[0]).toMatchObject({ calories: 200, protein: 20 });
    expect(toast()).toMatchObject({ message: en.preferences.food.saveFailed, tone: 'error' });
  });
});
