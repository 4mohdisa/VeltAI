// Row 31: property tests on the serving rescale, merged in round 1597 from the rounds 1576, 1581,
// 1584 and 1588 files. The food detail sheet's rescale (src/__tests__/helpers/servingRescale.ts on
// the real basisOf, rescaleServing and roundFigure) and the new recipe screen's (ingredientFrom and
// ingredientFood). Fixed seeds; each block keeps its own run count. They pin the rounding as it is.
import { MACRO_PRECISION } from '@/lib/food/detailRescale';
import { basisOf, type DetailItem } from '@/lib/food/detailSubject';
import { ingredientFood, ingredientFrom } from '@/lib/food/recipeIngredient';
import type { FoodResult } from '@/lib/mock/data';
import { pickFrom, type Pick } from '@/__tests__/helpers/seededPick';
import { GRAMS, rescale, roundTripLimit, seededFibreRow, seededRow } from '@/__tests__/helpers/servingRescale';

const EPSILON = 1e-9;
const MACROS = ['protein', 'carbs', 'fat'] as const;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

describe('serving rescale of a logged row (round 1576)', () => {
  const RUNS = 600;

  it('drifts 10 kcal at 7 g to 9 kcal after 3 g and back (the known case)', () => {
    const item: DetailItem = { id: 'x', name: 'Food', quantityG: 7, calories: 10, protein: 0, carbs: 0, fat: 0 };
    const there = rescale(item, 3);
    expect([there.calories, rescale(there, 7).calories]).toEqual([4, 9]);
  });

  // Rounding at the new serving is off by at most 0.5 kcal, and going back multiplies that by
  // original / new grams, so the drift is at most 0.5 + 0.5 * ratio. Below a ratio of 3 that
  // is at most 1 kcal, which covers every serving chip (half to double what was logged).
  it('moves calories by at most 0.5 + 0.5 x (original / new grams) there and back, and by 1 kcal below a ratio of 3', () => {
    const pick = pickFrom(1576);
    for (let i = 0; i < RUNS; i++) {
      const item = seededRow(pick);
      const grams = pick(GRAMS);
      const back = rescale(rescale(item, grams), item.quantityG);
      const drift = Math.abs(back.calories - item.calories);
      const ratio = item.quantityG / grams;
      expect({ item, grams, withinRatioBound: drift <= roundTripLimit(item.quantityG, grams) + EPSILON, withinOne: ratio >= 3 || drift <= 1 }).toEqual({
        item,
        grams,
        withinRatioBound: true,
        withinOne: true,
      });
    }
  });

  it('gives finite, non negative values for non negative inputs', () => {
    const pick = pickFrom(1577);
    for (let i = 0; i < RUNS; i++) {
      const item = seededRow(pick);
      const grams = pick([0, ...GRAMS]);
      const { calories, protein, carbs, fat, quantityG } = rescale(item, grams);
      const values = [calories, protein, carbs, fat, quantityG];
      expect({ item, grams, ok: values.every((v) => Number.isFinite(v) && v >= 0) }).toEqual({ item, grams, ok: true });
    }
  });

  it('returns the same values when rescaled to the same serving', () => {
    const pick = pickFrom(1578);
    for (let i = 0; i < RUNS; i++) {
      const item = seededRow(pick);
      expect(rescale(item, item.quantityG)).toEqual(item);
    }
  });
});

describe('serving rescale (round 1581)', () => {
  const RUNS = 200;

  it('keeps kcal within 0.5 + 0.5 x (original / new grams) after a rescale and back', () => {
    const pick = pickFrom(1581);
    for (let i = 0; i < RUNS; i++) {
      const item = seededRow(pick);
      const grams = pick(GRAMS);
      const drift = Math.abs(rescale(rescale(item, grams), item.quantityG).calories - item.calories);
      expect({ item, grams, within: drift <= roundTripLimit(item.quantityG, grams) + EPSILON }).toEqual({ item, grams, within: true });
    }
  });

  it('lands one rescale within 0.5 kcal of the exact share of the logged kcal', () => {
    const pick = pickFrom(1582);
    for (let i = 0; i < RUNS; i++) {
      const item = seededRow(pick);
      const grams = pick(GRAMS);
      const exact = (item.calories * grams) / item.quantityG;
      const off = Math.abs(rescale(item, grams).calories - exact);
      expect({ item, grams, within: off <= 0.5 + EPSILON }).toEqual({ item, grams, within: true });
    }
  });

  it('never gives a negative macro, there or back', () => {
    const pick = pickFrom(1583);
    for (let i = 0; i < RUNS; i++) {
      const item = seededRow(pick);
      const grams = pick(GRAMS);
      const there = rescale(item, grams);
      const back = rescale(there, item.quantityG);
      const macros = [there, back].flatMap((r) => [r.protein, r.carbs, r.fat]);
      expect({ item, grams, ok: macros.every((v) => v >= 0) }).toEqual({ item, grams, ok: true });
    }
  });

  it('makes every figure zero at a zero serving', () => {
    const pick = pickFrom(1584);
    for (let i = 0; i < RUNS; i++) {
      const item = seededRow(pick);
      const { quantityG, calories, protein, carbs, fat } = rescale(item, 0);
      expect({ item, figures: [quantityG, calories, protein, carbs, fat] }).toEqual({ item, figures: [0, 0, 0, 0, 0] });
    }
  });

  it('gives a zero gram row no basis, so a serving change cannot rescale it', () => {
    const pick = pickFrom(1585);
    for (let i = 0; i < RUNS; i++) {
      const item = { ...seededRow(pick), quantityG: 0 };
      expect({ item, basis: basisOf(item) }).toEqual({ item, basis: null });
    }
  });
});

describe('per 100 g basis and serving rescale (round 1584)', () => {
  const RUNS = 300;

  /** A food's per 100 g figures: a row logged at 100 g is its own basis. */
  const per100Food = (pick: Pick): DetailItem => ({ ...seededRow(pick), quantityG: 100 });

  // Macros are kept to one decimal place, so each rounding is off by at most half of 0.1 g.
  it('moves each macro by at most (0.5 + 0.5 x original / new grams) / 10 g after a rescale and back', () => {
    const pick = pickFrom(1584);
    for (let i = 0; i < RUNS; i++) {
      const logged = seededRow(pick);
      const grams = pick(GRAMS);
      const back = rescale(rescale(logged, grams), logged.quantityG);
      const limit = roundTripLimit(logged.quantityG, grams) / MACRO_PRECISION + EPSILON;
      const within = MACROS.map((k) => Math.abs(back[k] - logged[k]) <= limit);
      expect({ logged, grams, within }).toEqual({ logged, grams, within: [true, true, true] });
    }
  });

  // Logging rounds once (at most half a unit off the food), and the move scales that by new /
  // logged grams and rounds again: at most 0.5 + 0.5 x new / logged grams kcal off the food, and
  // a tenth of that for each macro.
  it("keeps a moved row within 0.5 + 0.5 x (new / logged grams) kcal, and a tenth of that per macro, of the food's own figures", () => {
    const pick = pickFrom(1585);
    for (let i = 0; i < RUNS; i++) {
      const food = per100Food(pick);
      const logged = rescale(food, pick(GRAMS));
      const grams = pick(GRAMS);
      const moved = rescale(logged, grams);
      const limit = roundTripLimit(grams, logged.quantityG) + EPSILON;
      const off = (k: 'calories' | (typeof MACROS)[number]) => Math.abs(moved[k] - (food[k] * grams) / 100);
      const within = [off('calories') <= limit, ...MACROS.map((k) => off(k) <= limit / MACRO_PRECISION)];
      expect({ food, loggedG: logged.quantityG, grams, within }).toEqual({
        food,
        loggedG: logged.quantityG,
        grams,
        within: [true, true, true, true],
      });
    }
  });
});

describe('fibre in the serving rescale (round 1597)', () => {
  const RUNS = 300;

  // Fibre is rounded like the other macros, so it gets their round trip limit; a row with no
  // fibre figure gets none, there or back.
  it('moves fibre by at most (0.5 + 0.5 x original / new grams) / 10 g there and back, and gives a row with no fibre none', () => {
    const pick = pickFrom(1597);
    for (let i = 0; i < RUNS; i++) {
      const logged = seededFibreRow(pick);
      const grams = pick(GRAMS);
      const back = rescale(rescale(logged, grams), logged.quantityG);
      const limit = roundTripLimit(logged.quantityG, grams) / MACRO_PRECISION + EPSILON;
      const within = Math.abs((back.fibre ?? NaN) - (logged.fibre ?? NaN)) <= limit;
      const unknownStays = !('fibre' in rescale(rescale(seededRow(pick), grams), logged.quantityG));
      expect({ logged, grams, within, unknownStays }).toEqual({ logged, grams, within: true, unknownStays: true });
    }
  });
});

describe('new recipe ingredient rescale (round 1588)', () => {
  const RUNS = 200;
  const RECIPE_MACROS = [...MACROS, 'fibre'] as const;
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

  // Macros are not rounded on this path, so only kcal can drift.
  it('keeps kcal within 0.5 + 0.5 x (original / new grams) and every macro unchanged after a move and back', () => {
    const pick = pickFrom(1588);
    for (let i = 0; i < RUNS; i++) {
      const ing = ingredientFrom(food(pick), pick(GRAMS));
      const grams = pick(GRAMS);
      const moved = ingredientFrom(ingredientFood(ing), grams);
      const back = ingredientFrom(ingredientFood(moved), ing.quantity_g);
      const kcal = Math.abs(back.calories - ing.calories) <= roundTripLimit(ing.quantity_g, grams) + EPSILON;
      const macros = RECIPE_MACROS.map((k) => near(back[k], ing[k]));
      expect({ ing, grams, kcal, macros }).toEqual({ ing, grams, kcal: true, macros: [true, true, true, true] });
    }
  });

  it('never gives a weight of 0 or less, or a negative or non-finite figure, for a weight above 0', () => {
    const pick = pickFrom(1589);
    for (let i = 0; i < RUNS; i++) {
      const grams = pick(GRAMS);
      const ing = ingredientFrom(ingredientFood(ingredientFrom(food(pick), pick(GRAMS))), grams);
      const figures = [ing.calories, ...RECIPE_MACROS.map((k) => ing[k])];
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
