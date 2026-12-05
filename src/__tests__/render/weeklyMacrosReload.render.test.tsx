// PHASE4_ROWS.md row 31: the weekly macro totals (useWeeklyMacros) follow a food change
// while their screen stays open, online and offline, without polling. Real hook, store
// and queue; fetch is mocked (foodServerMock.ts), and the list call answers by day.
import { useEffect } from 'react';

import { useWeeklyMacros } from '@/lib/data';
import { api, type FoodLog } from '@/lib/api';
import { isoDate } from '@/lib/date/localDate';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { deleteFoodItem, editFoodItem, logMeal } from '@/lib/data/mutations';
import { __resetForTests, flush, pendingCount, setQueueAccount } from '@/lib/offline/queue';
import { act, renderScreen } from './helpers';
import { installFoodServer, type FoodServer } from './foodServerMock';

const TODAY = isoDate(new Date());
const PASTA = { name: 'Pasta', quantityG: 100, calories: 200, protein: 10, carbs: 30, fat: 4 };

let server: FoodServer;
let list: jest.SpyInstance;
let week: ReturnType<typeof useWeeklyMacros>;
let count = 0;
const newId = () => `88888888-8888-4888-8888-${String(++count).padStart(12, '0')}`;
const protein = () => week.data[6].protein;

const serverRow = (grams: number): FoodLog => ({
  id: newId(),
  user_id: 'u1',
  date: TODAY,
  meal_type: 'Lunch',
  food_name: 'Food',
  brand: null,
  barcode: null,
  quantity: 100,
  unit: 'g',
  calories: 200,
  protein: grams,
  carbs: 0,
  fat: 0,
  fibre: 0,
  source: 'manual',
  status: 'confirmed',
  scan_results: null,
  created_at: `${TODAY}T02:00:00Z`,
  version: '1',
});

function Probe() {
  const read = useWeeklyMacros();
  useEffect(() => {
    week = read;
  });
  return null;
}

const settle = () =>
  act(async () => {
    for (let i = 0; i < 5; i += 1) await new Promise((r) => setImmediate(r));
  });

/** The screen is open over a day holding one food of `grams` protein. */
async function open(grams = 5): Promise<string> {
  server.rows = [serverRow(grams)];
  await hydrateFoodLog(TODAY);
  renderScreen(<Probe />);
  await settle();
  expect([protein(), week.isLoading, week.error]).toEqual([grams, false, null]);
  return server.rows[0].id;
}
async function change(run: () => void) {
  act(run);
  expect(week.isLoading).toBe(false);
  await settle();
}

beforeEach(async () => {
  await __resetForTests();
  useFoodStore.getState().reset();
  useFoodStore.setState({ byDate: {}, meals: [] });
  server = installFoodServer();
  list = jest.spyOn(api.foodLogs, 'list').mockImplementation(async (params) => {
    if (server.mode === 'down') throw new TypeError('Network request failed');
    return server.rows.filter((r) => r.date === params?.date).map((r) => ({ ...r }));
  });
});
afterEach(() => jest.restoreAllMocks());

test('a food deleted while the screen is open leaves the week', async () => {
  const id = await open();
  await change(() => deleteFoodItem(id));
  expect([protein(), server.rows]).toEqual([0, []]);
});

test('an edit while the screen is open shows in the week, before and after it is saved', async () => {
  const id = await open();
  await change(() => editFoodItem(id, { protein: 25 }));
  expect([protein(), server.rows[0].protein]).toEqual([25, 25]);
});

test('a food added while the screen is open shows in the week', async () => {
  await open();
  await change(() => {
    logMeal('Lunch', PASTA, 'manual', false, TODAY);
    server.rows.push(serverRow(10));
  });
  expect(protein()).toBe(15);
});

test.each([
  ['added', () => void logMeal('Lunch', PASTA, 'manual', false, TODAY), 15],
  ['edited', (id: string) => editFoodItem(id, { protein: 25 }), 25],
  ['deleted', (id: string) => deleteFoodItem(id), 0],
])('a food %s offline shows in the week, with no error over the open chart', async (_name, run, want) => {
  const id = await open();
  server.mode = 'down';
  await change(() => run(id));
  expect([protein(), pendingCount(), week.error]).toEqual([want, 1, null]);

  server.mode = 'ok';
  if (want === 15) server.rows.push(serverRow(10));
  await act(async () => void (await flush()));
  await settle();
  expect([protein(), pendingCount()]).toEqual([want, 0]);
});

test('nothing is read again while nothing changes, or for a scan still under review', async () => {
  await open();
  const reads = list.mock.calls.length;
  await settle();
  await change(() => {
    const id = logMeal('Lunch', { ...PASTA, protein: 0 }, 'photo', true, TODAY);
    useFoodStore.getState().updateScannedItem(id, { status: 'ready' });
    useFoodStore.getState().updateScannedItem(id, { quantityG: 150 });
  });
  expect([list.mock.calls.length, protein()]).toEqual([reads, 5]);
});

test('a first read that fails, and a retry that fails, report the error', async () => {
  server.mode = 'down';
  renderScreen(<Probe />);
  await settle();
  expect([week.error, week.isLoading]).toEqual([expect.any(Error), false]);

  server.mode = 'ok';
  server.rows = [serverRow(5)];
  act(() => week.refetch());
  await settle();
  expect([protein(), week.error]).toEqual([5, null]);

  server.mode = 'down';
  act(() => week.refetch());
  await settle();
  expect([protein(), week.error]).toEqual([5, expect.any(Error)]);
});

describe('row 31, item 11: another account', () => {
  beforeEach(() => setQueueAccount('user-a'));

  test('clears the week, shows loading and reads again', async () => {
    await open();
    let answer: (rows: FoodLog[]) => void = () => undefined;
    list.mockClear();
    list.mockReturnValue(new Promise<FoodLog[]>((resolve) => (answer = resolve)));
    await act(() => setQueueAccount('user-b'));
    expect([protein(), week.isLoading, week.error]).toEqual([0, true, null]);
    expect(list).toHaveBeenCalledTimes(7);

    answer([serverRow(8)]);
    await settle();
    expect([protein(), week.isLoading, week.error]).toEqual([8, false, null]);
  });

  test.each([
    ['switch', 'user-b'],
    ['sign-out', null],
  ])("a read that fails after a %s brings none of the last account's rows back", async (_label, account) => {
    await open();
    server.mode = 'down';
    await act(() => setQueueAccount(account));
    await settle();
    expect([protein(), week.isLoading, week.error]).toEqual([0, false, expect.any(Error)]);
  });

  test("drops the last account's error, and its late answer", async () => {
    server.mode = 'down';
    renderScreen(<Probe />);
    await settle();
    expect(week.error).toEqual(expect.any(Error));

    let answerA: (rows: FoodLog[]) => void = () => undefined;
    list.mockReturnValue(new Promise<FoodLog[]>((resolve) => (answerA = resolve)));
    act(() => week.refetch());
    list.mockReturnValue(new Promise<FoodLog[]>(() => undefined));
    await act(() => setQueueAccount('user-b'));
    answerA([serverRow(5)]);
    await settle();
    expect([protein(), week.isLoading, week.error]).toEqual([0, true, null]);
  });
});
