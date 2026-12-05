// The food detail sheet's serving rescale, for property tests. The sheet (src/app/food/detail.tsx,
// applyGrams and draft) scales basisOf(row) to the new serving, rounds kcal to whole numbers and
// grams and macros to MACRO_PRECISION, and saves those rounded values; the next edit rescales
// from them. Its own helpers are private to the screen, so this mirrors them.
import type { RecipeIngredient } from '@/lib/api';
import { basisOf, type DetailItem } from '@/lib/food/detailSubject';
import type { FoodResult } from '@/lib/mock/data';
import type { Pick } from './seededPick';

/** detail.tsx keeps grams and macros to one decimal place (its MACRO_PRECISION). */
export const MACRO_PRECISION = 10;

const num = (v: number, precision = 1) => Math.max(0, Math.round(v * precision) / precision);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

export const GRAMS = [...range(400).map((g) => g + 1), 750, 1000, 2500];
const KCAL = [...range(1200), 2400, 5000];
const MACRO = range(1500).map((v) => v / MACRO_PRECISION);

/** A logged row as the sheet saves one: whole grams, whole kcal, macros to one decimal place. */
export const seededRow = (pick: Pick): DetailItem => ({
  id: 'x',
  name: 'Food',
  quantityG: pick(GRAMS),
  calories: pick(KCAL),
  protein: pick(MACRO),
  carbs: pick(MACRO),
  fat: pick(MACRO),
});

/** The values the sheet saves after a serving change to `grams` (the pad sends whole grams). */
export function rescale(item: DetailItem, grams: number): DetailItem {
  const basis = basisOf(item);
  if (!basis) throw new Error('a row with a weight has a basis');
  const factor = num(grams, MACRO_PRECISION) / 100;
  return {
    ...item,
    quantityG: num(grams, MACRO_PRECISION),
    calories: num(Math.round(basis.calories * factor)),
    protein: num(basis.protein * factor, MACRO_PRECISION),
    carbs: num(basis.carbs * factor, MACRO_PRECISION),
    fat: num(basis.fat * factor, MACRO_PRECISION),
  };
}

/** The most a there-and-back rescale moves kcal: 0.5 at the new serving, scaled back by
 *  original / new grams, plus 0.5 on the way back. */
export const roundTripLimit = (originalG: number, newG: number) => 0.5 + 0.5 * (originalG / newG);

/** The new recipe screen's ingredient at `grams` (src/app/food/new-recipe.tsx, ingredientFrom,
 *  private to the screen): kcal rounded to whole numbers, macros and grams as they come. */
export function recipeIngredient(food: FoodResult, grams: number): RecipeIngredient {
  const scale = (per100?: number | null) => ((per100 ?? 0) * grams) / 100;
  return {
    food_name: food.name,
    quantity_g: grams,
    calories: Math.round(scale(food.kcalPer100)),
    protein: scale(food.protein),
    carbs: scale(food.carbs),
    fat: scale(food.fat),
    fibre: scale(food.fibre),
  };
}

/** The per 100 g food an ingredient is edited from (the screen's editRow), through basisOf. */
export function recipeFoodOf(ing: RecipeIngredient): FoodResult {
  const basis = basisOf({ quantityG: ing.quantity_g, calories: ing.calories, protein: ing.protein, carbs: ing.carbs, fat: ing.fat, fibre: ing.fibre });
  if (!basis) throw new Error('a recipe ingredient has a weight');
  return { name: ing.food_name, kcalPer100: basis.calories, protein: basis.protein, carbs: basis.carbs, fat: basis.fat, fibre: basis.fibre };
}
