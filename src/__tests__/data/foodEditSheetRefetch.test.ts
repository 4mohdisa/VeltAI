// PHASE4_ROWS.md row 31: an edit sheet open while the app refetches the log saves on
// the version it was opened with, so it cannot overwrite a change it never showed.
// Real store and API client; fetch is mocked (foodServerMock.ts).
import { useToastStore } from '@/components/display/toastStore';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { editFoodItem } from '@/lib/data/mutations';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests } from '@/lib/offline/queue';
import { installFoodServer, type FoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const DAY = '2026-11-30';
const ID = '11111111-1111-4111-8111-111111111111';

let server: FoodServer;
const settle = () => new Promise((r) => setImmediate(r));
const items = () => (useFoodStore.getState().byDate[DAY] ?? []).flatMap((m) => m.items);
const toast = () => useToastStore.getState().current;
/** Another device saves protein 20. */
const editElsewhere = () => Object.assign(server.rows[0], { protein: 20, version: '2' });

/** Open the sheet on the row as it is now. Saving sends every field it shows. */
function openSheet() {
  const [{ name, quantityG, calories, protein, carbs, fat, version }] = items();
  return async (changes: { calories?: number; name?: string }) => {
    editFoodItem(ID, { name, quantityG, calories, protein, carbs, fat, ...changes }, undefined, version);
    await settle();
  };
}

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

test('a save after a refetch brought a change is refused: edit kept, log refetched, error shown', async () => {
  const save = openSheet();
  editElsewhere();
  await hydrateFoodLog(DAY);
  expect(items()).toEqual([expect.objectContaining({ protein: 20, version: '2' })]);
  await save({ calories: 300 });

  expect(server.patches).toEqual([expect.objectContaining({ calories: 300, version: '1' })]);
  expect(server.rows[0]).toMatchObject({ calories: 200, protein: 20 });
  expect(items()).toEqual([expect.objectContaining({ calories: 300, version: '2' })]);
  expect(toast()).toMatchObject({ message: en.preferences.food.saveFailed, tone: 'error' });
});

test('saving again from a sheet opened after that lands', async () => {
  const save = openSheet();
  editElsewhere();
  await hydrateFoodLog(DAY);
  await save({ calories: 300 });
  await openSheet()({ calories: 300 });
  expect(server.patches.map((p) => p.version)).toEqual(['1', '2']);
  expect(server.rows[0]).toMatchObject({ calories: 300 });
});

test('a save after a refetch that brought no change lands', async () => {
  const save = openSheet();
  await hydrateFoodLog(DAY);
  await save({ calories: 300 });
  expect(server.rows[0]).toMatchObject({ calories: 300 });
  expect(toast()).toBeNull();
});

test.each([
  ['answered', async () => settle()],
  ['answered and refetched', async () => settle().then(() => hydrateFoodLog(DAY))],
  ['still on the wire', async () => undefined],
])("a sheet opened on this device's own unanswered edit saves once it is %s", async (_case, wait) => {
  void openSheet()({ calories: 300 });
  const save = openSheet();
  await wait();
  await save({ name: 'Big oats' });
  expect(server.rows[0]).toMatchObject({ food_name: 'Big oats', calories: 300 });
  expect(toast()).toBeNull();
});

test("a sheet left open over two of this device's own edits still saves", async () => {
  const save = openSheet();
  editFoodItem(ID, { name: 'Oat' });
  await settle();
  editFoodItem(ID, { name: 'Oats' });
  await settle();
  await save({ calories: 300 });
  expect(server.rows[0]).toMatchObject({ calories: 300 });
  expect(toast()).toBeNull();
});

test("a change made elsewhere after this device's own edit is still refused", async () => {
  void openSheet()({ calories: 300 });
  const save = openSheet();
  await settle();
  editElsewhere();
  await hydrateFoodLog(DAY);
  await save({ name: 'Big oats' });
  expect(server.rows[0]).toMatchObject({ food_name: 'Oats', protein: 20 });
  expect(toast()).toMatchObject({ message: en.preferences.food.saveFailed });
});
