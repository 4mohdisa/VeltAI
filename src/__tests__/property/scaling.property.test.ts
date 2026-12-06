// Row 31, round 1646: property tests on the two per 100 g scalers, rescaleServing (the food
// detail sheet) and ingredientFrom (a new recipe's ingredient, and the barcode sheet's first
// serving). Fixed seeds, 250 cases per property. Kcal is a whole number on both, so it is held
// to its rounding: within 0.5 of the exact share, and a split serving within 1 of the whole.
import { rescaleServing } from '@/lib/food/detailRescale';
import { ingredientFrom } from '@/lib/food/recipeIngredient';
import type { FoodResult } from '@/lib/mock/data';
import { pickFrom, type Pick } from '@/__tests__/helpers/seededPick';
import { GRAMS } from '@/__tests__/helpers/servingRescale';

const SEEDS = [1646, 1647];
const PER_SEED = 125;
const EPSILON = 1e-9;
const MACRO_SPLIT_LIMIT = 0.05;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

// Labels and search hits carry per 100 g figures with one decimal place.
const PER100_KCAL = range(9000).map((v) => v / 10);
const PER100_MACRO = range(1000).map((v) => v / 10);

type Figures = { calories: number; protein: number; carbs: number; fat: number; fibre: number };
type Scaler = { name: string; scale: (food: Figures, grams: number) => Figures };

const SCALERS: Scaler[] = [
  {
    name: 'rescaleServing',
    scale: (food, grams) => ({ fibre: 0, ...rescaleServing(food, String(grams)) }),
  },
  {
    name: 'ingredientFrom',
    scale: ({ calories, ...macros }, grams) => {
      const hit: FoodResult = { name: 'Food', kcalPer100: calories, ...macros };
      const { calories: kcal, protein, carbs, fat, fibre } = ingredientFrom(hit, grams);
      return { calories: kcal, protein, carbs, fat, fibre };
    },
  },
];

const foodOf = (pick: Pick): Figures => ({
  calories: pick(PER100_KCAL),
  protein: pick(PER100_MACRO),
  carbs: pick(PER100_MACRO),
  fat: pick(PER100_MACRO),
  fibre: pick(PER100_MACRO),
});

function forEachCase(run: (pick: Pick) => void) {
  for (const seed of SEEDS) {
    const pick = pickFrom(seed);
    for (let i = 0; i < PER_SEED; i++) run(pick);
  }
}

describe.each(SCALERS)('$name', ({ scale }) => {
  test('100 g gives the per 100 g figures back, kcal as a whole number', () => {
    forEachCase((pick) => {
      const food = foodOf(pick);
      expect({ food, got: scale(food, 100) }).toEqual({ food, got: { ...food, calories: Math.round(food.calories) } });
    });
  });

  test('a then b adds up to a plus b: within 0.05 g per macro, and 1 kcal', () => {
    forEachCase((pick) => {
      const food = foodOf(pick);
      const [a, b] = [pick(GRAMS), pick(GRAMS)];
      const [first, second, whole] = [scale(food, a), scale(food, b), scale(food, a + b)];
      const off = (k: keyof Figures) => Math.abs(first[k] + second[k] - whole[k]);
      const within = [
        off('calories') <= 1,
        ...(['protein', 'carbs', 'fat', 'fibre'] as const).map((k) => off(k) <= MACRO_SPLIT_LIMIT + EPSILON),
      ];
      expect({ food, a, b, within }).toEqual({ food, a, b, within: [true, true, true, true, true] });
    });
  });

  test('kcal is within 0.5 of the exact share', () => {
    forEachCase((pick) => {
      const food = foodOf(pick);
      const grams = pick(GRAMS);
      const off = Math.abs(scale(food, grams).calories - (food.calories * grams) / 100);
      expect({ food, grams, within: off <= 0.5 + EPSILON }).toEqual({ food, grams, within: true });
    });
  });

  test('a non negative food and weight never give a negative figure', () => {
    forEachCase((pick) => {
      const food = foodOf(pick);
      const grams = pick([0, ...GRAMS]);
      const got = scale(food, grams);
      expect({ food, grams, ok: Object.values(got).every((v) => v >= 0) }).toEqual({ food, grams, ok: true });
    });
  });

  test.each([
    ['250 kcal and 12.5 g protein per 100 g at 40 g', { calories: 250, protein: 12.5, carbs: 30, fat: 8, fibre: 4 }, 40, { calories: 100, protein: 5, carbs: 12, fat: 3.2, fibre: 1.6 }],
    ['52.5 kcal per 100 g at 50 g rounds 26.25 to 26', { calories: 52.5, protein: 0, carbs: 10, fat: 0, fibre: 0 }, 50, { calories: 26, protein: 0, carbs: 5, fat: 0, fibre: 0 }],
    ['the 0.45 kcal edge at 3 g rounds to 0', { calories: 15, protein: 10, carbs: 0, fat: 0, fibre: 0 }, 3, { calories: 0, protein: 0.3, carbs: 0, fat: 0, fibre: 0 }],
  ])('pin: %s', (_name, food, grams, want) => {
    const got = scale(food, grams);
    for (const k of Object.keys(want) as (keyof Figures)[]) expect([k, got[k]]).toEqual([k, expect.closeTo(want[k], 9)]);
  });
});
