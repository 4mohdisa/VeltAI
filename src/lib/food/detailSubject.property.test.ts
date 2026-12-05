// Row 31, round 1576: property tests on the serving rescale of a logged row. The sheet
// (src/app/food/detail.tsx, applyGrams and draft) scales basisOf(row) to the new serving,
// rounds kcal to whole numbers and macros to MACRO_PRECISION, and saves those rounded
// values; the next edit rescales from them. These tests pin that behaviour as it is.
import { basisOf, type DetailItem } from '@/lib/food/detailSubject';
import { pickFrom, type Pick } from '@/__tests__/helpers/seededPick';

const RUNS = 600;
// detail.tsx keeps grams and macros to one decimal place (its MACRO_PRECISION).
const MACRO_PRECISION = 10;
const EPSILON = 1e-9;

const num = (v: number, precision = 1) => Math.max(0, Math.round(v * precision) / precision);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const GRAMS = [...range(400).map((g) => g + 1), 750, 1000, 2500];
const KCAL = [...range(1200), 2400, 5000];
const MACRO = range(1500).map((v) => v / MACRO_PRECISION);

const row = (pick: Pick): DetailItem => ({
  id: 'x',
  name: 'Food',
  quantityG: pick(GRAMS),
  calories: pick(KCAL),
  protein: pick(MACRO),
  carbs: pick(MACRO),
  fat: pick(MACRO),
});

/** The values the sheet saves after a serving change to `grams` (the pad sends whole grams). */
function rescale(item: DetailItem, grams: number): DetailItem {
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

describe('serving rescale of a logged row', () => {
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
      const item = row(pick);
      const grams = pick(GRAMS);
      const back = rescale(rescale(item, grams), item.quantityG);
      const drift = Math.abs(back.calories - item.calories);
      const ratio = item.quantityG / grams;
      expect({ item, grams, withinRatioBound: drift <= 0.5 + 0.5 * ratio + EPSILON, withinOne: ratio >= 3 || drift <= 1 }).toEqual({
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
      const item = row(pick);
      const grams = pick([0, ...GRAMS]);
      const { calories, protein, carbs, fat, quantityG } = rescale(item, grams);
      const values = [calories, protein, carbs, fat, quantityG];
      expect({ item, grams, ok: values.every((v) => Number.isFinite(v) && v >= 0) }).toEqual({ item, grams, ok: true });
    }
  });

  it('returns the same values when rescaled to the same serving', () => {
    const pick = pickFrom(1578);
    for (let i = 0; i < RUNS; i++) {
      const item = row(pick);
      expect(rescale(item, item.quantityG)).toEqual(item);
    }
  });
});
