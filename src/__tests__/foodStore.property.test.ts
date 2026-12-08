// PHASE4_ROWS.md row 31, round 260: property tests on the food store's meal totals
// (src/lib/data/foodStore.ts): recompute, and the row patch every edit action shares
// (editFoodItem, setItemStatus, updateScannedItem, resolvePending). Seeded, so a failure replays.
import { recompute, useFoodStore, type StoredMeal } from '@/lib/data/foodStore';
import type { ScanItemStatus } from '@/lib/types';
import {
  AMOUNTS,
  anyItem,
  anyMeal,
  dayMeals,
  forEachRun,
  loadDay,
  MACROS,
  NAMES,
  SLOTS,
  STATUSES,
  summed,
  totals,
} from './helpers/foodStoreGen';

const SEED = 260_000;

beforeEach(() => useFoodStore.getState().reset());

describe('meal totals properties', () => {
  test('recompute sets each total to the sum of the rows that count, and nothing else', () => {
    forEachRun(SEED, (pick) => {
      const meal = anyMeal(pick, pick(SLOTS));
      const out = recompute(meal);
      expect(totals(out)).toEqual(summed(meal.items));
      expect({ ...out, ...totals(meal) }).toEqual(meal);
    });
  });

  test('recompute run twice gives the same meal as once', () => {
    forEachRun(SEED, (pick) => {
      const once = recompute(anyMeal(pick, pick(SLOTS)));
      expect(recompute(once)).toEqual(once);
    });
  });

  test('an empty meal, or one whose rows are all zero, totals zero', () => {
    forEachRun(SEED, (pick) => {
      const zero = { quantityG: 0, calories: 0, protein: 0, carbs: 0, fat: 0 };
      const items = pick([[], Array.from({ length: pick([1, 2, 4]) }, () => ({ ...anyItem(pick), ...zero }))]);
      expect(totals(recompute({ ...anyMeal(pick, pick(SLOTS)), items }))).toEqual({ calories: 0, protein: 0, carbs: 0, fat: 0 });
    });
  });

  test('any names and large amounts keep every total finite', () => {
    forEachRun(SEED, (pick) => {
      const out = recompute(anyMeal(pick, pick(SLOTS)));
      for (const key of MACROS) expect(Number.isFinite(out[key])).toBe(true);
    });
  });

  test('after an edit every meal on the day totals its rows that count', () => {
    forEachRun(SEED, (pick) => {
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
    forEachRun(SEED, (pick) => {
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
    forEachRun(SEED, (pick) => {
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
