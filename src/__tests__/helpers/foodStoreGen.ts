// Seeded food store inputs for the meal totals property tests (foodStore*.property.test.ts).
import { countsInTotals, recompute, useFoodStore, type StoredFoodItem, type StoredMeal } from '@/lib/data/foodStore';
import type { MealSlot } from '@/lib/mock/data';
import type { ScanItemStatus } from '@/lib/types';
import { pickFrom, type Pick } from './seededPick';

const RUNS = 300;
export const DAY = '2026-11-20';
export const SLOTS: MealSlot[] = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
export const STATUSES: (ScanItemStatus | undefined)[] = [undefined, 'analyzing', 'ready', 'confirmed', 'failed'];
export const NAMES = ['Oats', 'Crème brûlée', '寿司', 'Jalapeño 🌶️', 'Ελιές', 'ไก่ผัด', '', ' '];
export const AMOUNTS = [0, 0.1, 0.2, 1, 7.5, 33.3, 250, 1e6, 1e12];
export const MACROS = ['calories', 'protein', 'carbs', 'fat'] as const;

/** 300 runs, seeded from `base` up, so a failing run replays from its seed. */
export const forEachRun = (base: number, check: (pick: Pick) => void) => {
  for (let run = 0; run < RUNS; run++) check(pickFrom(base + run));
};

let nextId = 0;
export const anyItem = (pick: Pick): StoredFoodItem => ({
  id: `i${(nextId += 1)}`,
  name: pick(NAMES),
  quantityG: pick(AMOUNTS),
  calories: pick(AMOUNTS),
  protein: pick(AMOUNTS),
  carbs: pick(AMOUNTS),
  fat: pick(AMOUNTS),
  status: pick(STATUSES),
});

export const anyMeal = (pick: Pick, slot: MealSlot): StoredMeal => ({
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
export const summed = (items: StoredFoodItem[]) =>
  Object.fromEntries(MACROS.map((key) => [key, items.filter(countsInTotals).reduce((sum, it) => sum + it[key], 0)]));

export const totals = (m: StoredMeal) => ({ calories: m.calories, protein: m.protein, carbs: m.carbs, fat: m.fat });

/** A day of meals with at least one row, loaded into the store. */
export function loadDay(pick: Pick): StoredMeal[] {
  const meals = SLOTS.filter(() => pick([true, false]))
    .map((slot) => recompute(anyMeal(pick, slot)))
    .filter((m) => m.items.length > 0);
  if (meals.length === 0) meals.push(recompute({ ...anyMeal(pick, 'Lunch'), items: [anyItem(pick)] }));
  useFoodStore.setState({ selectedDate: DAY, byDate: { [DAY]: meals }, meals });
  return meals;
}

export const dayMeals = () => useFoodStore.getState().byDate[DAY];
