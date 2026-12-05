// What a number pad keeps from typed or pasted text (src/components/common/NumberEntryBar.tsx),
// and how a kept entry reads as a number (src/app/gym/session.tsx, PlannedValuesForm.tsx).
// Pure, so the rules can be tested without rendering.

export type NumberEntryMode = 'numeric' | 'decimal';

// The native keyboard feeds the whole string: a decimal comma (es/fr keyboards)
// reads as a point, unless the text is grouped in thousands (a pasted 1,234 or
// 1,234.5; an es-style 1.234,5 drops its grouping points first), strip what the
// mode disallows, keep a single decimal group, drop leading zeros. Whole-number
// mode rounds a pasted decimal rather than dropping its point, so 12.5 is kept
// as 13, never as 125. It rounds on the digits, not through a float, which writes
// 21 or more digits in exponent notation ("1e+21" would fit a five-digit pad).
const THOUSANDS_GROUPED = /^[1-9]\d{0,2}(,\d{3})+(\.\d*)?$/;
const POINT_GROUPED = /^[1-9]\d{0,2}(\.\d{3})+,\d*$/;

function sanitise(raw: string, mode: NumberEntryMode): string {
  const text = mode === 'decimal' && POINT_GROUPED.test(raw) ? raw.replace(/\./g, '') : raw;
  const kept = text
    .replace(/,/g, mode === 'decimal' && !THOUSANDS_GROUPED.test(text) ? '.' : '')
    .replace(/[^0-9.]/g, '')
    .replace(/^(\d*\.\d*).*$/, '$1');
  const whole = mode === 'decimal' || !kept.includes('.') ? kept : roundedWhole(kept);
  return whole.replace(/^0+(?=\d)/, '');
}

/** A kept decimal rounded half up to a whole number, or '' when it has no digit. */
function roundedWhole(kept: string): string {
  if (!/\d/.test(kept)) return '';
  const [int, fraction] = kept.split('.');
  return String(BigInt(int || '0') + (fraction >= '5' ? 1n : 0n));
}

/** The entry kept from raw text, or null when the change is refused: no field takes a
 *  negative, and a key past the cap is refused, not cut later. */
export function keptEntry(raw: string, mode: NumberEntryMode, maxLength: number): string | null {
  const next = sanitise(raw, mode);
  return raw.includes('-') || next.length > maxLength ? null : next;
}

/** A kept entry as a number; blank or non-numeric is undefined (field unset). */
export function entryNumber(s: string): number | undefined {
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : undefined;
}
