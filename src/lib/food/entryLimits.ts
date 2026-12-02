// The server's per-entry bounds for one food log. Mirrors MaxItemCalories,
// MaxItemMacroG and MaxItemGrams in backend/internal/food/handlers.go and must
// not drift from them: a total over these is refused with a 400, and offline it
// shows in the day until the queued write is refused.
export const ENTRY_LIMITS = {
  calories: 20000,
  macroG: 2000,
  quantity: 20000,
} as const;

type EntryTotals = { calories: number; protein: number; carbs: number; fat: number; fibre?: number; quantity?: number };

/** True when any total of one entry is over the server's bound. */
export const overEntryLimit = (e: EntryTotals): boolean =>
  e.calories > ENTRY_LIMITS.calories ||
  [e.protein, e.carbs, e.fat, e.fibre ?? 0].some((g) => g > ENTRY_LIMITS.macroG) ||
  (e.quantity ?? 0) > ENTRY_LIMITS.quantity;
