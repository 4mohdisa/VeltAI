// Row 31, round 1588: property tests on the new recipe screen's rescale: an ingredient from a per
// 100 g food (ingredientFrom), edited back to its per 100 g figures through basisOf
// (ingredientFood, the screen's editRow), moved to another weight and back. 200 seeded cases each.
import { ingredientFood, ingredientFrom } from '@/lib/food/recipeIngredient';
import type { FoodResult } from '@/lib/mock/data';
import { pickFrom, type Pick } from '@/__tests__/helpers/seededPick';
import { GRAMS, roundTripLimit } from '@/__tests__/helpers/servingRescale';

const RUNS = 200;
const EPSILON = 1e-9;
const MACROS = ['protein', 'carbs', 'fat', 'fibre'] as const;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
// Search hits carry per 100 g figures with decimals.
const PER100_KCAL = range(9000).map((v) => v / 10);
const PER100_MACRO = range(1000).map((v) => v / 10);

const food = (pick: Pick): FoodResult => ({
  name: 'Food',
  kcalPer100: pick(PER100_KCAL),
  protein: pick(PER100_MACRO),
  carbs: pick(PER100_MACRO),
  fat: pick(PER100_MACRO),
  fibre: pick(PER100_MACRO),
});
const near = (got: number, want: number) => Math.abs(got - want) <= EPSILON * Math.max(1, Math.abs(want));

describe('new recipe ingredient rescale, round 1588', () => {
  // Macros are not rounded on this path, so only kcal can drift.
  it('keeps kcal within 0.5 + 0.5 x (original / new grams) and every macro unchanged after a move and back', () => {
    const pick = pickFrom(1588);
    for (let i = 0; i < RUNS; i++) {
      const ing = ingredientFrom(food(pick), pick(GRAMS));
      const grams = pick(GRAMS);
      const moved = ingredientFrom(ingredientFood(ing), grams);
      const back = ingredientFrom(ingredientFood(moved), ing.quantity_g);
      const kcal = Math.abs(back.calories - ing.calories) <= roundTripLimit(ing.quantity_g, grams) + EPSILON;
      const macros = MACROS.map((k) => near(back[k], ing[k]));
      expect({ ing, grams, kcal, macros }).toEqual({ ing, grams, kcal: true, macros: [true, true, true, true] });
    }
  });

  it('never gives a weight of 0 or less, or a negative or non-finite figure, for a weight above 0', () => {
    const pick = pickFrom(1589);
    for (let i = 0; i < RUNS; i++) {
      const grams = pick(GRAMS);
      const ing = ingredientFrom(ingredientFood(ingredientFrom(food(pick), pick(GRAMS))), grams);
      const figures = [ing.calories, ...MACROS.map((k) => ing[k])];
      expect({ grams, weight: ing.quantity_g, ok: figures.every((v) => Number.isFinite(v) && v >= 0) }).toEqual({
        grams,
        weight: grams,
        ok: true,
      });
    }
  });

  // Each ingredient's kcal is rounded once, so two together are within 0.5 kcal each of their foods.
  it("adds two ingredients' kcal to within 0.5 kcal per ingredient of their foods' exact share", () => {
    const pick = pickFrom(1590);
    for (let i = 0; i < RUNS; i++) {
      const parts = [food(pick), food(pick)].map((f) => ({ f, grams: pick(GRAMS) }));
      const total = parts.reduce((sum, { f, grams }) => sum + ingredientFrom(f, grams).calories, 0);
      const exact = parts.reduce((sum, { f, grams }) => sum + (f.kcalPer100 * grams) / 100, 0);
      expect({ parts, within: Math.abs(total - exact) <= 0.5 * parts.length + EPSILON }).toEqual({ parts, within: true });
    }
  });
});
