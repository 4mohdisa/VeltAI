// PHASE4_ROWS.md row 31, hunt round 1434: property tests on the gym set entry
// (src/app/gym/session.tsx). A set's weight pad is decimal and its reps pad whole
// numbers, both capped at five characters; what the pad keeps (keptEntry) is read
// back with entryNumber when the session is saved. 200 seeded strings of blanks,
// spaces, decimals, minus signs, long figures, non-ASCII digits, letters and unit
// words. Pure logic, no render.
import { entryNumber, keptEntry } from '@/lib/numberEntry';
import { displayToKg, kgToDisplay, type WeightUnit } from '@/lib/units';
import { pickFrom } from './helpers/seededPick';

const RUNS = 200;
const PAD_MAX_LENGTH = 5;
const TOKENS = [
  '', ' ', '0', '1', '5', '9', '12', '.', ',', '-', '1e5', '99999999',
  '٣', '１', '²', 'a', 'e', 'kg', 'lb', 'NaN', 'Infinity',
] as const;
const LENGTHS = [0, 1, 2, 3, 4, 6] as const;
const UNITS: readonly WeightUnit[] = ['kg', 'lb'];

type Case = { raw: string; unit: WeightUnit };

/** The same 200 cases every run, the empty string first. */
function cases(seed: number): Case[] {
  const pick = pickFrom(seed);
  return Array.from({ length: RUNS }, (_, i) => ({
    raw: i === 0 ? '' : Array.from({ length: pick(LENGTHS) }, () => pick(TOKENS)).join(''),
    unit: pick(UNITS),
  }));
}

/** What a set saves for raw text typed into a pad, or null when the pad refuses it. */
function saved(raw: string, mode: 'decimal' | 'numeric') {
  const kept = keptEntry(raw, mode, PAD_MAX_LENGTH);
  return kept === null ? null : { kept, value: entryNumber(kept) };
}

const failing = <T>(all: T[], ok: (c: T) => boolean) => all.filter((c) => !ok(c));
const ALL = cases(1434);
const isSafe = (v: number | undefined) => v === undefined || (Number.isFinite(v) && v >= 0);

describe('gym set entry', () => {
  it('never saves NaN, Infinity or a negative weight', () => {
    expect(failing(ALL, ({ raw }) => {
      const s = saved(raw, 'decimal');
      return s === null || isSafe(s.value);
    })).toEqual([]);
  });

  it('saves reps only as whole numbers of zero or more', () => {
    expect(failing(ALL, ({ raw }) => {
      const s = saved(raw, 'numeric');
      return s === null || (isSafe(s.value) && (s.value === undefined || Number.isInteger(s.value)));
    })).toEqual([]);
  });

  it('refuses any text with a minus and anything past the five-character cap', () => {
    expect(failing(ALL, ({ raw }) => {
      const s = saved(raw, 'decimal');
      return raw.includes('-') ? s === null : s === null || s.kept.length <= PAD_MAX_LENGTH;
    })).toEqual([]);
  });

  it('keeps no letter, space or non-ASCII digit', () => {
    expect(failing(ALL, ({ raw }) => {
      const s = saved(raw, 'decimal');
      return s === null || /^\d*\.?\d*$/.test(s.kept);
    })).toEqual([]);
  });

  it('round trips a saved weight through kg and lb within one display step', () => {
    const halfStepKg = displayToKg(0.05, 'lb');
    expect(failing(ALL, ({ raw, unit }) => {
      const value = saved(raw, 'decimal')?.value;
      if (value === undefined) return true;
      const kg = displayToKg(value, unit);
      const shown = kgToDisplay(kg, unit);
      const back = displayToKg(kgToDisplay(kg, 'lb'), 'lb');
      return Math.abs(shown - value) <= 0.05 + 1e-9 && Math.abs(back - kg) <= halfStepKg + 1e-9;
    })).toEqual([]);
  });

  it('covers typed numbers, blanks and refusals', () => {
    const outcomes = ALL.map(({ raw }) => saved(raw, 'decimal'));
    expect(outcomes.some((s) => s === null)).toBe(true);
    expect(outcomes.some((s) => s !== null && s.value === undefined)).toBe(true);
    expect(outcomes.some((s) => s?.value !== undefined && !Number.isInteger(s.value))).toBe(true);
  });
});
