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

/** The message key for a refused entry. */
export type EntryLimitMessage = 'labelScan.amountNotNumber' | 'labelScan.amountNegative' | 'labelScan.amountTooLarge';

/** Each total of one entry, with its bound. */
const boundedTotals = (e: EntryTotals): [number, number][] => [
  [e.calories, ENTRY_LIMITS.calories],
  ...[e.protein, e.carbs, e.fat, e.fibre ?? 0].map((g): [number, number] => [g, ENTRY_LIMITS.macroG]),
  [e.quantity ?? 0, ENTRY_LIMITS.quantity],
];

/** Why the server would not take this entry, or null when it would: a total that is
 *  not a number (a server figure that is missing reads as NaN once scaled), a negative
 *  one, or one past its bound. */
export function entryLimitMessage(e: EntryTotals): EntryLimitMessage | null {
  const totals = boundedTotals(e);
  if (totals.some(([total]) => Number.isNaN(total))) return 'labelScan.amountNotNumber';
  if (totals.some(([total]) => total < 0)) return 'labelScan.amountNegative';
  if (totals.some(([total, bound]) => total > bound)) return 'labelScan.amountTooLarge';
  return null;
}

/** True when any total of one entry is one the server would not take. */
export const overEntryLimit = (e: EntryTotals): boolean => entryLimitMessage(e) !== null;
