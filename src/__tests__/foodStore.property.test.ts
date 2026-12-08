// PHASE4_ROWS.md row 31, round 260: property tests on the food store's meal totals
// (src/lib/data/foodStore.ts): recompute, and the row patch every edit action shares
// (editFoodItem, setItemStatus, updateScannedItem, resolvePending). Seeded, so a failure replays.
import { countsInTotals, recompute, useFoodStore, type StoredFoodItem, type StoredMeal } from '@/lib/data/foodStore';
import type { MealSlot } from '@/lib/mock/data';
import type { ScanItemStatus } from '@/lib/types';
import { pickFrom, type Pick } from './helpers/seededPick';

const RUNS = 300;
const DAY = '2026-11-20';
const SLOTS: MealSlot[] = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
const STATUSES: (ScanItemStatus | undefined)[] = [undefined, 'analyzing', 'ready', 'confirmed', 'failed'];
const NAMES = ['Oats', 'Crème brûlée', '寿司', 'Jalapeño 🌶️', 'Ελιές', 'ไก่ผัด', '', ' '];
const AMOUNTS = [0, 0.1, 0.2, 1, 7.5, 33.3, 250, 1e6, 1e12];
const MACROS = ['calories', 'protein', 'carbs', 'fat'] as const;

const forEachRun = (check: (pick: Pick) => void) => {
  for (let run = 0; run < RUNS; run++) check(pickFrom(260_000 + run));
};

let nextId = 0;
const anyItem = (pick: Pick): StoredFoodItem => ({
  id: `i${(nextId += 1)}`,
  name: pick(NAMES),
  quantityG: pick(AMOUNTS),
  calories: pick(AMOUNTS),
  protein: pick(AMOUNTS),
  carbs: pick(AMOUNTS),
  fat: pick(AMOUNTS),
  status: pick(STATUSES),
});

const anyMeal = (pick: Pick, slot: MealSlot): StoredMeal => ({
  id: `m${(nextId += 1)}`,
  slot,
  time: '08:00',
  method: 'manual',
  calories: pick(AMOUNTS),
  protein: pick(AMOUNTS),
  carbs: pick(AMOUNTS),
  fat: pick(AMOUNTS),
  items: Array.from({ length: pick([0, 1, 2, 3, 5]) }, () => anyItem(pick)),
});

/** The four totals the way a reader would add them up: only rows that count. */
const summed = (items: StoredFoodItem[]) =>
  Object.fromEntries(MACROS.map((key) => [key, items.filter(countsInTotals).reduce((sum, it) => sum + it[key], 0)]));

const totals = (m: StoredMeal) => ({ calories: m.calories, protein: m.protein, carbs: m.carbs, fat: m.fat });

/** A day of meals with at least one row, loaded into the store. */
function loadDay(pick: Pick): StoredMeal[] {
  const meals = SLOTS.filter(() => pick([true, false]))
    .map((slot) => recompute(anyMeal(pick, slot)))
    .filter((m) => m.items.length > 0);
  if (meals.length === 0) meals.push(recompute({ ...anyMeal(pick, 'Lunch'), items: [anyItem(pick)] }));
  useFoodStore.setState({ selectedDate: DAY, byDate: { [DAY]: meals }, meals });
  return meals;
}

const dayMeals = () => useFoodStore.getState().byDate[DAY];

beforeEach(() => useFoodStore.getState().reset());

describe('meal totals properties', () => {
  test('recompute sets each total to the sum of the rows that count, and nothing else', () => {
    forEachRun((pick) => {
      const meal = anyMeal(pick, pick(SLOTS));
      const out = recompute(meal);
      expect(totals(out)).toEqual(summed(meal.items));
      expect({ ...out, ...totals(meal) }).toEqual(meal);
    });
  });

  test('recompute run twice gives the same meal as once', () => {
    forEachRun((pick) => {
      const once = recompute(anyMeal(pick, pick(SLOTS)));
      expect(recompute(once)).toEqual(once);
    });
  });

  test('an empty meal, or one whose rows are all zero, totals zero', () => {
    forEachRun((pick) => {
      const zero = { quantityG: 0, calories: 0, protein: 0, carbs: 0, fat: 0 };
      const items = pick([[], Array.from({ length: pick([1, 2, 4]) }, () => ({ ...anyItem(pick), ...zero }))]);
      expect(totals(recompute({ ...anyMeal(pick, pick(SLOTS)), items }))).toEqual({ calories: 0, protein: 0, carbs: 0, fat: 0 });
    });
  });

  test('any names and large amounts keep every total finite', () => {
    forEachRun((pick) => {
      const out = recompute(anyMeal(pick, pick(SLOTS)));
      for (const key of MACROS) expect(Number.isFinite(out[key])).toBe(true);
    });
  });

  test('after an edit every meal on the day totals its rows that count', () => {
    forEachRun((pick) => {
      const target = pick(loadDay(pick).flatMap((m) => m.items));
      const store = useFoodStore.getState();
      const edit = pick([
        () => store.editFoodItem(target.id, { calories: pick(AMOUNTS), fat: pick(AMOUNTS), name: pick(NAMES) }),
        () => store.setItemStatus(target.id, pick(STATUSES.filter((s): s is ScanItemStatus => s !== undefined))),
        () => store.updateScannedItem(target.id, { protein: pick(AMOUNTS), carbs: pick(AMOUNTS) }),
      ]);
      edit();
      for (const meal of dayMeals()) expect(totals(meal)).toEqual(summed(meal.items));
    });
  });

  test('patching one row leaves every other row as it was', () => {
    forEachRun((pick) => {
      const before = loadDay(pick);
      const target = pick(before.flatMap((m) => m.items));
      useFoodStore.getState().editFoodItem(target.id, { calories: pick(AMOUNTS), protein: pick(AMOUNTS), status: pick(STATUSES) });
      const others = (meals: StoredMeal[]) => meals.flatMap((m) => m.items).filter((it) => it.id !== target.id);
      expect(others(dayMeals())).toEqual(others(before));
      const untouched = before.filter((m) => !m.items.some((it) => it.id === target.id));
      expect(dayMeals().filter((m) => !m.items.some((it) => it.id === target.id))).toEqual(untouched);
    });
  });

  test('patching a row and then restoring its old values gives back the same totals', () => {
    forEachRun((pick) => {
      const before = loadDay(pick);
      const target = pick(before.flatMap((m) => m.items));
      const { calories, protein, carbs, fat, status } = target;
      const store = useFoodStore.getState();
      store.editFoodItem(target.id, { calories: pick(AMOUNTS), protein: pick(AMOUNTS), carbs: pick(AMOUNTS), fat: pick(AMOUNTS) });
      store.setItemStatus(target.id, pick(STATUSES.filter((s): s is ScanItemStatus => s !== undefined)));
      store.editFoodItem(target.id, { calories, protein, carbs, fat, status });
      expect(dayMeals().map(totals)).toEqual(before.map(totals));
    });
  });
});
