// PHASE4_ROWS.md row 31: the weekly macro totals leave out a food whose delete is still
// queued, use the values of an edit still queued, and count the adds and scan confirms
// still queued, once. Real store and queue; fetch is
// mocked (foodServerMock.ts), and the list call answers one day at a time.
import { api, type FoodLog } from '@/lib/api';
import { addDays, isoDate } from '@/lib/date/localDate';
import { useFoodStore } from '@/lib/data/foodStore';
import { fetchWeeklyMacros, hydrateFoodLog } from '@/lib/data/hooks';
import { deleteFoodItem, editFoodItem, logMeal } from '@/lib/data/mutations';
import { saveScannedItem } from '@/lib/data/scan';
import { __resetForTests, __resetMemoryForTests, flush, pendingCount } from '@/lib/offline/queue';
import { answerOnce, installFoodServer, type FoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const TODAY = isoDate(new Date());
const EARLIER = addDays(TODAY, -3);
const ZERO = { protein: 0, carbs: 0, fat: 0, fibre: 0 };
const PASTA = { protein: 10, carbs: 30, fat: 4, fibre: 2 };
const OATS = { protein: 5, carbs: 20, fat: 3, fibre: 1 };

let server: FoodServer;
let count = 0;
const settle = () => new Promise((r) => setImmediate(r));
const newId = () => `66666666-6666-4666-8666-${String(++count).padStart(12, '0')}`;

const serverRow = (date: string, macros: typeof ZERO): FoodLog => ({
  id: newId(),
  user_id: 'u1',
  date,
  meal_type: 'Lunch',
  food_name: 'Food',
  brand: null,
  barcode: null,
  quantity: 100,
  unit: 'g',
  calories: 200,
  ...macros,
  source: 'manual',
  status: 'confirmed',
  scan_results: null,
  created_at: `${date}T02:00:00Z`,
  version: '1',
});

/** The server holds these rows, and the app has read their day. */
async function logged(...rows: FoodLog[]) {
  server.rows = rows;
  for (const date of new Set(rows.map((r) => r.date))) await hydrateFoodLog(date);
  return rows.map((r) => r.id);
}
async function offline(change: () => void) {
  server.mode = 'down';
  change();
  await settle();
  server.mode = 'ok';
}
function restart() {
  __resetMemoryForTests();
  useFoodStore.getState().reset();
}
async function dayTotals(day: string) {
  const { date, ...totals } = (await fetchWeeklyMacros()).find((d) => d.date === day)!;
  expect(date).toBe(day);
  return totals;
}

beforeEach(async () => {
  await __resetForTests();
  useFoodStore.getState().reset();
  server = installFoodServer();
  jest.spyOn(api.foodLogs, 'list').mockImplementation(async (params) =>
    server.rows.filter((r) => r.date === params?.date).map((r) => ({ ...r })),
  );
});
afterEach(() => jest.restoreAllMocks());

test.each([
  ['today', TODAY],
  ['an earlier day', EARLIER],
])('a food with a queued delete is left out: %s', async (_name, day) => {
  const [pasta] = await logged(serverRow(day, PASTA), serverRow(day, OATS));
  await offline(() => deleteFoodItem(pasta));
  expect([pendingCount(), server.rows.length]).toEqual([1, 2]);
  expect(await dayTotals(day)).toEqual(OATS);
});

test('it is still left out after a restart, and once the delete is sent', async () => {
  const [pasta] = await logged(serverRow(TODAY, PASTA), serverRow(TODAY, OATS));
  await offline(() => deleteFoodItem(pasta));
  restart();
  expect(await dayTotals(TODAY)).toEqual(OATS);

  await flush();
  await settle();
  expect([pendingCount(), server.rows.length]).toEqual([0, 1]);
  expect(await dayTotals(TODAY)).toEqual(OATS);
});

test('a food whose queued delete the server refuses counts again', async () => {
  const [pasta] = await logged(serverRow(TODAY, PASTA));
  await offline(() => deleteFoodItem(pasta));
  expect(await dayTotals(TODAY)).toEqual(ZERO);

  answerOnce(400);
  await flush();
  await settle();
  expect(pendingCount()).toBe(0);
  expect(await dayTotals(TODAY)).toEqual(PASTA);
});

test('a food with a queued edit counts with the edited values, after a restart too', async () => {
  const [pasta] = await logged(serverRow(TODAY, PASTA));
  await offline(() => editFoodItem(pasta, { protein: 25, carbs: 50 }));
  expect([pendingCount(), server.rows[0].protein]).toEqual([1, 10]);
  expect(await dayTotals(TODAY)).toEqual({ ...PASTA, protein: 25, carbs: 50 });

  restart();
  expect(await dayTotals(TODAY)).toEqual({ ...PASTA, protein: 25, carbs: 50 });
});

test('a food with nothing queued is unchanged by what is queued for another', async () => {
  const [, oats] = await logged(serverRow(EARLIER, PASTA), serverRow(TODAY, OATS));
  await offline(() => deleteFoodItem(oats));
  expect(await dayTotals(EARLIER)).toEqual(PASTA);
  expect(await dayTotals(TODAY)).toEqual(ZERO);
});

test('an empty week is seven days of zeros', async () => {
  const days = await fetchWeeklyMacros();
  expect(days).toEqual(Array.from({ length: 7 }, (_, i) => ({ date: addDays(TODAY, i - 6), ...ZERO })));
});

const food = (macros: typeof ZERO) => ({ name: 'Food', quantityG: 100, calories: 200, ...macros });
const add = (day: string, macros = PASTA) => offline(() => logMeal('Lunch', food(macros), 'manual', false, day));

/** A scan made in this session, under review, whose row the server holds as `ready`. */
async function scanned(): Promise<string> {
  const row = { ...serverRow(TODAY, PASTA), source: 'scan', status: 'ready', scan_results: { scan_session_id: newId() } };
  server.rows = [row];
  const id = logMeal('Lunch', food(PASTA), 'photo', true, TODAY);
  useFoodStore.getState().updateScannedItem(id, {
    status: 'ready',
    serverLogId: row.id,
    scanSessionId: row.scan_results.scan_session_id,
    estimatedWeightG: 100,
  });
  return id;
}
const SCANNED = { ...PASTA, fibre: 0 }; // a confirm carries no fibre

test('a queued add counts beside the rows the server has, after a restart too', async () => {
  await logged(serverRow(TODAY, OATS));
  await add(TODAY);
  expect([pendingCount(), server.rows.length]).toEqual([1, 1]);
  const both = { protein: 15, carbs: 50, fat: 7, fibre: 3 };
  expect(await dayTotals(TODAY)).toEqual(both);
  restart();
  expect(await dayTotals(TODAY)).toEqual(both);
});

test('a queued add that was edited counts with the edited values', async () => {
  await add(TODAY);
  const [{ id }] = useFoodStore.getState().byDate[TODAY].flatMap((m) => m.items);
  await offline(() => editFoodItem(id, { protein: 25 }));
  expect(await dayTotals(TODAY)).toEqual({ ...PASTA, protein: 25 });
});

test('a queued add that was deleted again does not count', async () => {
  await add(TODAY);
  const [{ id }] = useFoodStore.getState().byDate[TODAY].flatMap((m) => m.items);
  await offline(() => deleteFoodItem(id));
  expect(await dayTotals(TODAY)).toEqual(ZERO);
});

test('a ready scan with no confirm does not count; its queued confirm does, after a restart too', async () => {
  const id = await scanned();
  expect(await dayTotals(TODAY)).toEqual(ZERO);
  await offline(() => saveScannedItem(id));
  expect([pendingCount(), server.rows[0].status]).toEqual([1, 'ready']);
  expect(await dayTotals(TODAY)).toEqual(SCANNED);
  restart();
  expect(await dayTotals(TODAY)).toEqual(SCANNED);
});

test.each([
  ['the same day', TODAY],
  ['another day', EARLIER],
])('a queued confirm the server has already saved on %s counts once', async (_name, day) => {
  const id = await scanned();
  await offline(() => saveScannedItem(id));
  Object.assign(server.rows[0], { status: 'confirmed', date: day });
  expect(await dayTotals(TODAY)).toEqual(SCANNED);
  expect(await dayTotals(EARLIER)).toEqual(ZERO);
});

test('a queued add on another day of the week counts once, on that day', async () => {
  await add(EARLIER);
  const week = await fetchWeeklyMacros();
  expect(week.filter((d) => d.protein > 0)).toEqual([{ date: EARLIER, ...PASTA }]);
});

test('a queued add from before the week does not count', async () => {
  await add(addDays(TODAY, -7));
  expect((await fetchWeeklyMacros()).every((d) => d.protein === 0)).toBe(true);
});

test('a queued add that has been sent counts once', async () => {
  await add(TODAY);
  await flush();
  await settle();
  server.rows = [serverRow(TODAY, PASTA)];
  expect(pendingCount()).toBe(0);
  expect(await dayTotals(TODAY)).toEqual(PASTA);
});

test('a queued add that lands while the week is read counts once', async () => {
  await add(TODAY);
  jest.spyOn(api.foodLogs, 'list').mockImplementation(async (params) => {
    await flush();
    return params?.date === TODAY ? [serverRow(TODAY, PASTA)] : [];
  });
  expect(await dayTotals(TODAY)).toEqual(PASTA);
});

test('a queued delete of a food from before the week changes nothing', async () => {
  const before = addDays(TODAY, -7);
  const [old] = await logged(serverRow(before, OATS), serverRow(TODAY, PASTA));
  await offline(() => deleteFoodItem(old));
  expect(pendingCount()).toBe(1);
  expect((await fetchWeeklyMacros()).filter((d) => d.protein > 0)).toEqual([{ date: TODAY, ...PASTA }]);
});

test('a food deleted twice while offline is left out once', async () => {
  const [pasta] = await logged(serverRow(TODAY, PASTA), serverRow(TODAY, OATS));
  await offline(() => {
    deleteFoodItem(pasta);
    deleteFoodItem(pasta);
  });
  expect(pendingCount()).toBe(1);
  expect(await dayTotals(TODAY)).toEqual(OATS);
});
