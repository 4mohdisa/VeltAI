// The food detail sheet's serving rescale (src/app/food/detail.tsx): a per 100 g basis scaled to a
// new serving, and the rounding the sheet applies to what it shows and saves.
import type { FoodPer100 } from '@/lib/food/barcode';

/** The design keeps protein, carbs and fat to 1 decimal place: ×10, round, ÷10. Grams
 *  keep the same place, so a half gram logged elsewhere is not rounded up on save. */
export const MACRO_PRECISION = 10;

/** A field's text as a number: rounded to `precision` steps per unit, never below zero. */
export const roundFigure = (v: string, precision = 1) => Math.max(0, Math.round((Number(v) || 0) * precision) / precision);

/** The serving's figures from a per 100 g basis: kcal whole, the rest unrounded, and an unknown
 *  figure as zero. Fibre only when the basis has one. */
export function rescaleServing(per100: FoodPer100 & { fibre?: number }, grams: string) {
  const factor = roundFigure(grams, MACRO_PRECISION) / 100;
  const scaled = (key: keyof FoodPer100) => (per100[key] ?? 0) * factor;
  return {
    calories: Math.round(scaled('calories')),
    protein: scaled('protein'),
    carbs: scaled('carbs'),
    fat: scaled('fat'),
    ...(per100.fibre != null ? { fibre: per100.fibre * factor } : {}),
  };
}
