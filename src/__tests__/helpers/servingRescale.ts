// The food detail sheet's serving rescale, for property tests. The sheet (src/app/food/detail.tsx,
// applyGrams and draft) scales basisOf(row) to the new serving with rescaleServing, rounds kcal to
// whole numbers and grams and macros to MACRO_PRECISION with roundFigure, and saves those rounded
// values; the next edit rescales from them.
import { MACRO_PRECISION, rescaleServing, roundFigure } from '@/lib/food/detailRescale';
import { basisOf, type DetailItem } from '@/lib/food/detailSubject';
import type { Pick } from './seededPick';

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

/** A logged row with a fibre figure, also to one decimal place. */
export const seededFibreRow = (pick: Pick): DetailItem => ({ ...seededRow(pick), fibre: pick(MACRO) });

/** The values the sheet saves after a serving change to `grams` (the pad sends whole grams).
 *  Fibre only when the row has one, as the sheet's draft does. */
export function rescale(item: DetailItem, grams: number): DetailItem {
  const basis = basisOf(item);
  if (!basis) throw new Error('a row with a weight has a basis');
  const scaled = rescaleServing(basis, String(grams));
  return {
    ...item,
    quantityG: roundFigure(String(grams), MACRO_PRECISION),
    calories: roundFigure(String(scaled.calories)),
    protein: roundFigure(String(scaled.protein), MACRO_PRECISION),
    carbs: roundFigure(String(scaled.carbs), MACRO_PRECISION),
    fat: roundFigure(String(scaled.fat), MACRO_PRECISION),
    ...(scaled.fibre != null ? { fibre: roundFigure(String(scaled.fibre), MACRO_PRECISION) } : {}),
  };
}

/** The most a there-and-back rescale moves kcal: 0.5 at the new serving, scaled back by
 *  original / new grams, plus 0.5 on the way back. */
export const roundTripLimit = (originalG: number, newG: number) => 0.5 + 0.5 * (originalG / newG);
