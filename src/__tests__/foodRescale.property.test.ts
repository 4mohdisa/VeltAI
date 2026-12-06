// Row 31, round 1641: property tests on rescaleServing from a per 100 g basis, the path a barcode
// or catalog food takes in the food detail sheet (applyGrams), and the save rounding after it.
// Fixed seeds, 500 cases per invariant. The saved-row round trip is in
// src/lib/food/servingRescale.property.test.ts.
import { MACRO_PRECISION, rescaleServing, roundFigure } from '@/lib/food/detailRescale';
import { pickFrom, type Pick } from '@/__tests__/helpers/seededPick';
import { GRAMS, rescale } from '@/__tests__/helpers/servingRescale';
import type { DetailItem } from '@/lib/food/detailSubject';

const SEEDS = [1641, 1642, 1643, 1644, 1645];
const PER_SEED = 100;
const EPSILON = 1e-9;
const MACROS = ['protein', 'carbs', 'fat'] as const;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

type Per100 = Parameters<typeof rescaleServing>[0];

// Labels carry per 100 g figures with one decimal place, and any of them may be missing.
const KCAL = range(9000).map((v) => v / 10);
const MACRO = range(1000).map((v) => v / 10);
const GRAM_TEXT = [...GRAMS.map(String), '12.35', '0.5', '99.95', '250.04'];

/** About one figure in four is missing, so the missing-as-0 path is well covered. */
const orMissing = (pick: Pick, from: number[]) => (pick([true, false, false, false]) ? null : pick(from));

const per100Of = (pick: Pick): Per100 => ({
  calories: orMissing(pick, KCAL),
  protein: orMissing(pick, MACRO),
  carbs: orMissing(pick, MACRO),
  fat: orMissing(pick, MACRO),
  ...(pick([true, false]) ? { fibre: pick(MACRO) } : {}),
});

/** What the sheet saves after applyGrams: the draft's rounding, as a row the next edit reads. */
const saved = (per100: Per100, grams: number): DetailItem => {
  const s = rescaleServing(per100, String(grams));
  return {
    id: 'x',
    name: 'Food',
    quantityG: grams,
    calories: roundFigure(String(s.calories)),
    protein: roundFigure(String(s.protein), MACRO_PRECISION),
    carbs: roundFigure(String(s.carbs), MACRO_PRECISION),
    fat: roundFigure(String(s.fat), MACRO_PRECISION),
    ...(s.fibre != null ? { fibre: roundFigure(String(s.fibre), MACRO_PRECISION) } : {}),
  };
};

function forEachCase(run: (pick: Pick) => void) {
  for (const seed of SEEDS) {
    const pick = pickFrom(seed);
    for (let i = 0; i < PER_SEED; i++) run(pick);
  }
}

test('100 g gives the basis back: kcal rounded to whole, macros and fibre as they are, missing as 0', () => {
  forEachCase((pick) => {
    const per100 = per100Of(pick);
    const got = rescaleServing(per100, '100');
    expect({ per100, got }).toEqual({
      per100,
      got: {
        calories: Math.round(per100.calories ?? 0),
        protein: per100.protein ?? 0,
        carbs: per100.carbs ?? 0,
        fat: per100.fat ?? 0,
        ...(per100.fibre != null ? { fibre: per100.fibre } : {}),
      },
    });
  });
});

test('a saved serving rescaled to the same grams saves the same values', () => {
  forEachCase((pick) => {
    const row = saved(per100Of(pick), pick(GRAMS));
    expect(rescale(row, row.quantityG)).toEqual(row);
  });
});

// Saved at a, then moved to b <= a from the saved row: the error at a shrinks by b / a, so both
// rounded results are within 1 kcal and 0.1 g of each other.
test('saving at a then moving to b (b <= a) is within 1 kcal and 0.1 g of b from the basis', () => {
  forEachCase((pick) => {
    const per100 = per100Of(pick);
    const [b, a] = [pick(GRAMS), pick(GRAMS)].sort((x, y) => x - y);
    const chained = rescale(saved(per100, a), b);
    const direct = saved(per100, b);
    const off = [chained.calories - direct.calories, ...MACROS.map((k) => (chained[k] - direct[k]) * MACRO_PRECISION)];
    expect({ per100, a, b, within: off.every((d) => Math.abs(d) <= 1 + EPSILON) }).toEqual({ per100, a, b, within: true });
  });
});

// The sheet keeps one basis per visit and every chip scales it, so a rescale must leave it as it was.
test('a serving change leaves the basis untouched, so a second chip lands where it alone would', () => {
  forEachCase((pick) => {
    const per100 = per100Of(pick);
    const before = { ...per100 };
    const [a, b] = [pick(GRAM_TEXT), pick(GRAM_TEXT)];
    const alone = rescaleServing({ ...before }, b);
    rescaleServing(per100, a);
    expect({ basis: per100, second: rescaleServing(per100, b) }).toEqual({ basis: before, second: alone });
  });
});

test('every figure is finite and never negative, and kcal is a whole number', () => {
  forEachCase((pick) => {
    const per100 = per100Of(pick);
    const grams = pick(['', '0', ...GRAM_TEXT]);
    const got = rescaleServing(per100, grams);
    const figures = Object.values(got);
    const ok = figures.every((v) => Number.isFinite(v) && v >= 0) && Number.isInteger(got.calories);
    expect({ per100, grams, ok }).toEqual({ per100, grams, ok: true });
  });
});

test('a zero or empty serving, or a zero basis, gives zero everywhere', () => {
  forEachCase((pick) => {
    const per100 = per100Of(pick);
    const zeroBasis = { calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 };
    const figures = [
      ...Object.values(rescaleServing(per100, pick(['0', '', '0.0', '0.04']))),
      ...Object.values(rescaleServing(zeroBasis, pick(GRAM_TEXT))),
    ];
    expect({ per100, zero: figures.every((v) => v === 0) }).toEqual({ per100, zero: true });
  });
});

test('the same input gives the same output twice, and rounding a rounded figure changes nothing', () => {
  forEachCase((pick) => {
    const per100 = per100Of(pick);
    const grams = pick(GRAM_TEXT);
    expect(rescaleServing(per100, grams)).toEqual(rescaleServing(per100, grams));
    const once = Object.values(rescaleServing(per100, grams)).map((v) => roundFigure(String(v), MACRO_PRECISION));
    expect({ per100, grams, again: once.map((v) => roundFigure(String(v), MACRO_PRECISION)) }).toEqual({ per100, grams, again: once });
  });
});

test('pins: 52.5 kcal per 100 g at 50 g is 26 kcal, and 12.35 g reads as 12.4 g', () => {
  const per100 = { calories: 52.5, protein: 10, carbs: null, fat: 3.3 };
  expect(rescaleServing(per100, '50')).toEqual({ calories: 26, protein: 5, carbs: 0, fat: 1.65 });
  expect(rescaleServing(per100, '12.35').calories).toBe(7);
  expect(roundFigure('12.35', MACRO_PRECISION)).toBe(12.4);
});
