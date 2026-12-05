// The custom food form's typed figures (src/app/food/custom-food.tsx), per 100 g.
export type CustomFoodFields = { calories: string; protein: string; carbs: string; fat: string; fibre: string };
export type CustomFoodValues = { calories: number; protein: number; carbs: number; fat: number; fibre?: number };

/** A typed figure as a number, a comma read as the decimal point (2,5 is 2.5); null
 *  when blank or not a number. A negative stays negative, for the entry limit to refuse. */
export function typedNumber(s: string): number | null {
  const text = s.trim().replace(',', '.');
  const n = Number(text);
  return text === '' || Number.isNaN(n) ? null : n;
}

/** The figures of a custom food. A blank or unreadable macro is 0 g; a blank or
 *  unreadable fibre is "not known", which is not 0 g, so it is left out. */
export function customFoodValues(f: CustomFoodFields): CustomFoodValues {
  const fibre = typedNumber(f.fibre);
  return {
    calories: typedNumber(f.calories) ?? 0,
    protein: typedNumber(f.protein) ?? 0,
    carbs: typedNumber(f.carbs) ?? 0,
    fat: typedNumber(f.fat) ?? 0,
    ...(fibre != null ? { fibre } : {}),
  };
}
