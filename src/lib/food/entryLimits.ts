// The server's per-entry bounds for one food log. Mirrors MaxItemCalories,
// MaxItemMacroG and MaxItemGrams in backend/internal/food/handlers.go, and its
// floor of 0, and must not drift from them (backend/tests/fixtures/entry_limits.json
// holds both sides to the same numbers): a total outside these is refused with a
// 400, and offline it shows in the day until the queued write is refused.
export const ENTRY_LIMITS = {
  calories: 20000,
  macroG: 2000,
  quantity: 20000,
} as const;

type EntryTotals = { calories: number; protein: number; carbs: number; fat: number; fibre?: number; quantity?: number };

/** A total the server would not take: negative, past its bound, or not a number at
 *  all (a server figure that is missing reads as NaN once scaled). */
const isPast = (total: number, bound: number) => !Number.isFinite(total) || total < 0 || total > bound;

/** True when any total of one entry is over the server's bound. */
export const overEntryLimit = (e: EntryTotals): boolean =>
  isPast(e.calories, ENTRY_LIMITS.calories) ||
  [e.protein, e.carbs, e.fat, e.fibre ?? 0].some((g) => isPast(g, ENTRY_LIMITS.macroG)) ||
  isPast(e.quantity ?? 0, ENTRY_LIMITS.quantity);
