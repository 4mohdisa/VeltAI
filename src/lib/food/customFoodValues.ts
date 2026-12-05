// Typed food figures, from the custom food form (src/app/food/custom-food.tsx) and the
// label scan review (src/app/food/label-scan.tsx).
export type CustomFoodFields = { calories: string; protein: string; carbs: string; fat: string; fibre: string };
export type CustomFoodValues = { calories: number; protein: number; carbs: number; fat: number; fibre?: number };

/** Digits with at most one decimal point, after an optional minus. */
const TYPED_NUMBER = /^-?(\d+\.?\d*|\.\d+)$/;

/** A typed figure as a number, a comma read as the decimal point (2,5 is 2.5); null
 *  when blank or not a number. A negative stays negative, for the entry limit to refuse. */
export function typedNumber(s: string): number | null {
  const text = s.trim().replace(',', '.');
  return TYPED_NUMBER.test(text) ? Number(text) : null;
}

/** A typed figure for saving: blank is 0, and unreadable text is NaN, for the entry
 *  limit to refuse rather than save as 0. */
export const typedFigure = (s: string): number => typedNumber(s) ?? (s.trim() === '' ? 0 : Number.NaN);

/** The figures of a custom food, read as label scan reads them: a blank macro is 0 g and
 *  an unreadable one NaN, for the entry limit to refuse; a blank or unreadable fibre is
 *  "not known", which is not 0 g, so it is left out. */
export function customFoodValues(f: CustomFoodFields): CustomFoodValues {
  const fibre = typedNumber(f.fibre);
  return {
    calories: typedFigure(f.calories),
    protein: typedFigure(f.protein),
    carbs: typedFigure(f.carbs),
    fat: typedFigure(f.fat),
    ...(fibre != null ? { fibre } : {}),
  };
}
