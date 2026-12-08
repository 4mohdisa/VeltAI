// The subject of the ONE food-detail sheet (`src/app/food/detail.tsx`).
//
// A STORE, not route params, for two reasons. A food name and its macros are
// personal data, and this repo never puts personal data in a query string. And
// the barcode case carries the product the scan already found, which no route
// param could hold.
import { create } from 'zustand';

import type { BarcodeProduct, FoodPer100 } from '@/lib/food/barcode';
import type { MealSlot } from '@/lib/mock/data';

/** The editable shape every subject collapses to once it is resolved. */
export type DetailItem = {
  id: string;
  name: string;
  quantityG: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  /** Grams of fibre, when the source behind this item had a figure. */
  fibre?: number;
  /** The logged row's version when the sheet was opened. */
  version?: string;
};

/** What the sheet was opened on. `mode` selects the sheet's behaviour:
 *  - `search`  a manual-search hit. The sheet shows energy only (the local dev
 *              catalog has nothing else), but a real API hit carries the per-100 g
 *              fibre through so the logged row keeps it.
 *  - `barcode` a scanned code, with the product the scanner's lookup found.
 *              Without one the sheet looks the code up itself.
 *  - `saved`   a dish in Saved foods (edit / un-save).
 *  - `logged`  a row already in the food log (edit / delete / save to my foods).
 *  - `review`  a scanned row still under review — rename only (the review card
 *              re-scales its own energy from the estimate, so editing macros
 *              here would fight it). */
export type DetailSubject =
  | {
      mode: 'search';
      name: string;
      kcalPer100: number | null;
      proteinPer100?: number | null;
      carbsPer100?: number | null;
      fatPer100?: number | null;
      fibrePer100?: number | null;
      /** The meal it was searched for; the meal for now when absent. */
      slot?: MealSlot;
    }
  | { mode: 'barcode'; code: string; slot?: MealSlot; product?: BarcodeProduct }
  | { mode: 'saved'; item: DetailItem; slot?: MealSlot }
  | { mode: 'logged'; item: DetailItem; slot?: MealSlot }
  | { mode: 'review'; item: DetailItem };

export type DetailMode = DetailSubject['mode'];

/** True for a figure its source has: null, undefined and non-finite are unknown. */
export const isKnownFigure = (value: number | null | undefined): value is number => Number.isFinite(value);

/** A figure as shown: an en dash when it is unknown, never a 0 nobody measured. */
export const figureText = (value: number | null | undefined, format: (known: number) => string): string =>
  isKnownFigure(value) ? format(value) : '–';

/** A scanned product's per-100 g figures. The mock database has no unknown ones. */
export const productBasis = (p: BarcodeProduct): FoodPer100 =>
  p.per100 ?? { calories: p.kcalPer100, protein: p.proteinPer100, carbs: p.carbsPer100, fat: p.fatPer100 };

/** A logged row's own per-100 g basis — its values divided by its weight. The
 *  only honest basis it has: no catalog lookup. Fibre is included only when the
 *  row has one. Null for a row with no weight, e.g. a kcal-only quick add. */
export function basisOf(
  item: Partial<DetailItem> & Pick<DetailItem, 'quantityG' | 'calories' | 'protein' | 'carbs' | 'fat'>,
): { calories: number; protein: number; carbs: number; fat: number; fibre?: number } | null {
  if (!(item.quantityG > 0)) return null;
  const k = 100 / item.quantityG;
  return {
    calories: item.calories * k,
    protein: item.protein * k,
    carbs: item.carbs * k,
    fat: item.fat * k,
    // Only when the row actually has one — an unknown fibre stays unknown
    // through a serving change.
    ...(item.fibre != null ? { fibre: item.fibre * k } : {}),
  };
}

/** Serving presets around what was logged: half, as logged, one and a half, double. */
export const presetsFor = (grams: number): number[] =>
  grams > 0 ? [...new Set([0.5, 1, 1.5, 2].map((k) => Math.round(grams * k)))].filter((g) => g > 0 && Number.isFinite(g)) : [];

type DetailSubjectState = {
  subject: DetailSubject | null;
  /** Meals logged from the sheet or the custom food form; the Food tab watches it to drop its `?slot`. */
  logs: number;
  openDetail: (subject: DetailSubject) => void;
  clearDetail: () => void;
  /** Clear the subject after a log, counting it. */
  finishDetail: () => void;
};

export const useDetailSubject = create<DetailSubjectState>((set) => ({
  subject: null,
  logs: 0,
  openDetail: (subject) => set({ subject }),
  clearDetail: () => set({ subject: null }),
  finishDetail: () => set((s) => ({ subject: null, logs: s.logs + 1 })),
}));

/** Set the subject, then `router.push('/food/detail')`. Kept separate from the
 *  navigation so each call site names the route it opens. */
export const openFoodDetail = (subject: DetailSubject) => useDetailSubject.getState().openDetail(subject);
