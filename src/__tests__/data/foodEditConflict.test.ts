// PHASE4_ROWS.md row 25: an edit the server refuses with 409, because the row
// changed since it was read, stays on screen over the refetched row and says so.
// Real store; fetch is mocked.
import { useToastStore } from '@/components/display/toastStore';
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { editFoodItem } from '@/lib/data/mutations';
import { saveScannedItem } from '@/lib/data/scan';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests } from '@/lib/offline/queue';
import { answerOnce, installFoodServer, type FoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const DAY = '2026-11-30';
const ID = '11111111-1111-4111-8111-111111111111';

let server: FoodServer;
const settle = () => new Promise((r) => setImmediate(r));
const meals = () => useFoodStore.getState().byDate[DAY] ?? [];
const items = () => meals().flatMap((m) => m.items);
const toast = () => useToastStore.getState().current;
/** Another device saves protein 20. */
const editElsewhere = () => Object.assign(server.rows[0], { protein: 20, version: '2' });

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
