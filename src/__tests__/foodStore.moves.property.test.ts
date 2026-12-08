// PHASE4_ROWS.md row 31, round 261: property tests on the food store's move, resolve and
// delete paths (src/lib/data/foodStore.ts: moveFoodItem, resolvePending, deleteFoodItem, and
// replaceItemId when the server's row is already there). Seeded, so a failure replays.
import { countsInTotals, useFoodStore, type StoredFoodItem, type StoredMeal } from '@/lib/data/foodStore';
import {
  AMOUNTS,
  anyItem,
  DAY,
  dayMeals,
  forEachRun,
  loadDay,
  MACROS,
  NAMES,
  SLOTS,
  summed,
  totals,
} from './helpers/foodStoreGen';

const SEED = 261_000;
const ZERO = { calories: 0, protein: 0, carbs: 0, fat: 0 };

/** Each meal's totals by slot; a slot with no meal totals zero. */
const bySlot = (meals: StoredMeal[]) =>
  Object.fromEntries(
    SLOTS.map((slot) => {
      const meal = meals.find((m) => m.slot === slot);
      return [slot, meal ? totals(meal) : ZERO];
    }),
  );

/** What one row adds to its meal's totals. */
const counted = (item: StoredFoodItem) => Object.fromEntries(MACROS.map((key) => [key, countsInTotals(item) ? item[key] : 0]));

/** Equal up to float rounding, which grows with the largest number that went into either
 *  side (`scale`): 1e12 + 0.1 - 1e12 is off by about 1e-4, not by 1e-9 of 0.1. */
const expectNear = (actual: Record<string, number>, expected: Record<string, number>, scale: Record<string, number> = expected) => {
  for (const key of MACROS) {
    expect(Math.abs(actual[key] - expected[key])).toBeLessThanOrEqual(1e-9 * Math.max(1, Math.abs(scale[key])));
  }
};

const rows = (meals: StoredMeal[]) => meals.flatMap((m) => m.items);

const expectEveryMealSummed = () => {
  for (const meal of dayMeals()) expect(totals(meal)).toEqual(summed(meal.items));
};

beforeEach(() => useFoodStore.getState().reset());

describe('move, resolve and delete properties', () => {
  test('a move takes exactly the row’s counted values from its meal and adds them to the target meal', () => {
    forEachRun(SEED, (pick) => {
      const before = loadDay(pick);
      const item = pick(rows(before));
      const from = before.find((m) => m.items.includes(item)) as StoredMeal;
      const to = pick(SLOTS.filter((slot) => slot !== from.slot));
      const was = bySlot(before);
      useFoodStore.getState().moveFoodItem(item.id, to);

      const now = bySlot(dayMeals());
      const moved = counted(item);
      expectNear(now[from.slot], Object.fromEntries(MACROS.map((k) => [k, was[from.slot][k] - moved[k]])), was[from.slot]);
      expectNear(now[to], Object.fromEntries(MACROS.map((k) => [k, was[to][k] + moved[k]])), now[to]);
      for (const slot of SLOTS.filter((s) => s !== from.slot && s !== to)) expect(now[slot]).toEqual(was[slot]);
      expectEveryMealSummed();
      expect(dayMeals().find((m) => m.slot === to)?.items).toContainEqual(item);
    });
  });

  test('a move to the meal the row is already in changes nothing', () => {
    forEachRun(SEED + 1_000, (pick) => {
      const before = loadDay(pick);
      const item = pick(rows(before));
      const from = before.find((m) => m.items.includes(item)) as StoredMeal;
      useFoodStore.getState().moveFoodItem(item.id, from.slot);
      expect(dayMeals()).toEqual(before);
    });
  });

  test('a move and a move back give every meal its first totals', () => {
    forEachRun(SEED + 2_000, (pick) => {
      const before = loadDay(pick);
      const item = pick(rows(before));
      const from = before.find((m) => m.items.includes(item)) as StoredMeal;
      const store = useFoodStore.getState();
      store.moveFoodItem(item.id, pick(SLOTS.filter((slot) => slot !== from.slot)));
      store.moveFoodItem(item.id, from.slot);
      const was = bySlot(before);
      const now = bySlot(dayMeals());
      for (const slot of SLOTS) expectNear(now[slot], was[slot]);
      expect(rows(dayMeals())).toHaveLength(rows(before).length);
    });
  });

  test('resolvePending leaves every meal totalling the rows that count, with any name and amount', () => {
    forEachRun(SEED + 3_000, (pick) => {
      const before = loadDay(pick);
      const item = pick(rows(before));
      const { id: _id, ...rest } = anyItem(pick);
      const resolved = { ...rest, name: pick(NAMES), calories: pick(AMOUNTS) };
      useFoodStore.getState().resolvePending(item.id, resolved);
      expectEveryMealSummed();
      for (const meal of dayMeals()) for (const key of MACROS) expect(Number.isFinite(meal[key])).toBe(true);
      const after = rows(dayMeals()).find((it) => it.id === item.id);
      expect(after).toMatchObject({ ...resolved, pending: false });
      expect(rows(dayMeals()).filter((it) => it.id !== item.id)).toEqual(rows(before).filter((it) => it.id !== item.id));
    });
  });

  test('after a delete the row is gone from every total and every other row is unchanged', () => {
    forEachRun(SEED + 4_000, (pick) => {
      const before = loadDay(pick);
      const item = pick(rows(before));
      const store = useFoodStore.getState();
      pick([
        () => store.deleteFoodItem(item.id),
        () => {
          // The server's copy is already on the day, so the local row is dropped in its favour.
          const serverCopy = { ...anyItem(pick), id: `server-${item.id}` };
          const host = pick(before);
          const meals = before.map((m) => (m === host ? { ...m, items: [...m.items, serverCopy] } : m));
          useFoodStore.setState({ byDate: { [DAY]: meals }, meals });
          store.replaceItemId(item.id, serverCopy.id);
        },
      ])();
      expect(rows(dayMeals()).some((it) => it.id === item.id)).toBe(false);
      expectEveryMealSummed();
      const others = (meals: StoredMeal[]) => rows(meals).filter((it) => it.id !== item.id && !it.id.startsWith('server-'));
      expect(others(dayMeals())).toEqual(others(before));
      expect(dayMeals().every((m) => m.items.length > 0)).toBe(true);
    });
  });
});
