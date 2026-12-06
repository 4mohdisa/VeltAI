// Row 31, round 1652: property tests on the per 100 g scalers that the earlier files do not pin.
// A food whose kcal is its Atwater sum (4 kcal per g protein and carbs, 9 per g fat) keeps that
// sum after scaling, within kcal's whole-number rounding, on both rescaleServing and
// ingredientFrom; and ingredientFrom, which does not round grams, gives zero at 0 g and never
// NaN or a negative at the edge values. Already pinned elsewhere: the basis back at 100 g
// (foodRescale and property/scaling), round trips (lib/food/servingRescale), rescaleServing at
// zero and finite (foodRescale). Fixed seeds, 500 cases per property.
import { rescaleServing } from '@/lib/food/detailRescale';
import { ingredientFrom } from '@/lib/food/recipeIngredient';
import { pickFrom, type Pick } from '@/__tests__/helpers/seededPick';
import { GRAMS } from '@/__tests__/helpers/servingRescale';

const SEEDS = [1652, 1653, 1654, 1655];
const PER_SEED = 125;
const EPSILON = 1e-9;
const EDGES = [0, 0.04, 0.5, 1, 999.9];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

const MACRO = [...range(1000).map((v) => v / 10), ...EDGES.filter((v) => v <= 100)];
const WEIGHT = [...GRAMS, ...EDGES];

type Macros = { protein: number; carbs: number; fat: number };
type Scaled = Macros & { calories: number };

const atwater = ({ protein, carbs, fat }: Macros) => 4 * protein + 4 * carbs + 9 * fat;

const SCALERS: { name: string; scale: (food: Macros, grams: number) => Scaled }[] = [
  {
    name: 'rescaleServing',
    scale: (food, grams) => rescaleServing({ ...food, calories: atwater(food) }, String(grams)),
  },
  {
    name: 'ingredientFrom',
    scale: (food, grams) => ingredientFrom({ name: 'Food', kcalPer100: atwater(food), ...food }, grams),
  },
];

const foodOf = (pick: Pick): Macros => ({ protein: pick(MACRO), carbs: pick(MACRO), fat: pick(MACRO) });

function forEachCase(run: (pick: Pick) => void) {
  for (const seed of SEEDS) {
    const pick = pickFrom(seed);
    for (let i = 0; i < PER_SEED; i++) run(pick);
  }
}

describe.each(SCALERS)('$name', ({ scale }) => {
  test('kcal stays within 0.5 of 4 x protein + 4 x carbs + 9 x fat of the scaled macros', () => {
    forEachCase((pick) => {
      const food = foodOf(pick);
      const grams = pick(WEIGHT);
      const got = scale(food, grams);
      expect({ food, grams, within: Math.abs(got.calories - atwater(got)) <= 0.5 + EPSILON }).toEqual({ food, grams, within: true });
    });
  });

  test.each([
    ['10 g protein, 20 g carbs and 5 g fat per 100 g at 30 g: 49.5 kcal rounds to 50', 30, { calories: 50, protein: 3, carbs: 6, fat: 1.5 }],
    ['the same food at 1 g: 1.65 kcal rounds to 2', 1, { calories: 2, protein: 0.1, carbs: 0.2, fat: 0.05 }],
  ])('pin: %s', (_name, grams, want) => {
    const got = scale({ protein: 10, carbs: 20, fat: 5 }, grams);
    for (const k of Object.keys(want) as (keyof Scaled)[]) expect([k, got[k]]).toEqual([k, expect.closeTo(want[k], 9)]);
  });
});

describe('ingredientFrom at the edges', () => {
  test('0 g gives zero everywhere, whatever the food', () => {
    forEachCase((pick) => {
      const food = foodOf(pick);
      const got = ingredientFrom({ name: 'Food', kcalPer100: pick([...EDGES, atwater(food)]), fibre: pick(MACRO), ...food }, 0);
      const figures = [got.calories, got.protein, got.carbs, got.fat, got.fibre];
      expect({ food, zero: figures.every((v) => v === 0) }).toEqual({ food, zero: true });
    });
  });

  test('a non negative food and weight never give NaN, Infinity or a negative figure', () => {
    forEachCase((pick) => {
      const hit = { name: 'Food', kcalPer100: pick([...EDGES, 900]), fibre: pick(MACRO), ...foodOf(pick) };
      const grams = pick(WEIGHT);
      const got = ingredientFrom(hit, grams);
      const figures = [got.calories, got.protein, got.carbs, got.fat, got.fibre];
      expect({ hit, grams, ok: figures.every((v) => Number.isFinite(v) && v >= 0) }).toEqual({ hit, grams, ok: true });
    });
  });

  // ingredientFrom does not round grams to 0.1 as rescaleServing does, so 0.04 g is not 0.
  test('pin: 0.04 g of a 165 kcal, 10 g protein food is 0 kcal and 0.004 g protein', () => {
    const got = ingredientFrom({ name: 'Food', kcalPer100: 165, protein: 10, carbs: 20, fat: 5, fibre: 0 }, 0.04);
    expect([got.calories, got.protein]).toEqual([0, expect.closeTo(0.004, 12)]);
  });
});
