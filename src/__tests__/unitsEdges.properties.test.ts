// PHASE4_ROWS.md row 31, hunt round 1031: property tests on src/lib/units.ts across every
// magnitude, from 0.001 to 1e15. unitsMacros and unitsDisplay cover the onboarding ranges and
// the shown text; this covers what they leave out: the same input always gives the same
// output, a value converted and saved back lands within half a display step of where it
// started, and empty, zero, huge and unicode-digit text (read with Number) never throws.
import {
  cmToFeetInches,
  displayToG,
  displayToKcal,
  displayToKg,
  feetInchesToCm,
  formatEnergy,
  formatHeight,
  formatMass,
  formatWeight,
  gToDisplay,
  kcalToDisplay,
  kgToDisplay,
} from '@/lib/units';
import { pickFrom } from './helpers/seededPick';

const SEED = 1031;
const RUNS = 500;

/** Zero and the extremes, then seeded values with 1 to 4 digits at magnitudes 1e-3 to 1e15. */
function values(): number[] {
  const pick = pickFrom(SEED);
  const digits = Array.from({ length: 9999 }, (_, i) => i + 1);
  const powers = Array.from({ length: 19 }, (_, i) => 10 ** (i - 3));
  const random = Array.from({ length: RUNS }, () => (pick(digits) / 1000) * pick(powers));
  return [0, 5e-324, 0.05, 0.5, 1e15, ...random];
}

/** Each conversion, the way back, and half its display step in display units. */
const CASES = [
  { name: 'weight in kg', to: (v: number) => kgToDisplay(v, 'kg'), back: (d: number) => displayToKg(d, 'kg'), half: 0.05 },
  { name: 'weight in lb', to: (v: number) => kgToDisplay(v, 'lb'), back: (d: number) => displayToKg(d, 'lb'), half: 0.05 },
  { name: 'food mass in g', to: (v: number) => gToDisplay(v, 'g'), back: (d: number) => displayToG(d, 'g'), half: 0.5 },
  { name: 'food mass in oz', to: (v: number) => gToDisplay(v, 'oz'), back: (d: number) => displayToG(d, 'oz'), half: 0.05 },
  { name: 'energy in kcal', to: (v: number) => kcalToDisplay(v, 'kcal'), back: (d: number) => displayToKcal(d, 'kcal'), half: 0.5 },
  { name: 'energy in kJ', to: (v: number) => kcalToDisplay(v, 'kJ'), back: (d: number) => displayToKcal(d, 'kJ'), half: 0.5 },
  {
    name: 'height in ft and in',
    to: (v: number) => cmToFeetInches(v).feet * 12 + cmToFeetInches(v).inches,
    back: (inches: number) => feetInchesToCm(0, inches),
    half: 0.5,
  },
];

describe.each(CASES)('$name', ({ to, back, half }) => {
  test('is finite, never negative, the same every time, and saved back within half a step', () => {
    for (const v of values()) {
      const shown = to(v);
      // A relative allowance for the last bits a double can hold at 1e15.
      const near = Math.abs(back(shown) - v) <= back(half) + v * 1e-12;
      const ok = Number.isFinite(shown) && shown >= 0 && to(v) === shown && near;
      expect({ v, ok }).toEqual({ v, ok: true });
    }
  });
});

describe('typed text read with Number', () => {
  const formats = (v: number) => [formatWeight(v, 'lb'), formatMass(v, 'oz'), formatEnergy(v, 'kJ'), formatHeight(v, 'ftin'), formatHeight(v, 'cm')];

  test.each(['', '0', ' 0 '])('%j shows as zero', (text) => {
    expect(formats(Number(text))).toEqual(['0 lb', '0 oz', '0 kJ', '0 ft 0 in', '0 cm']);
  });

  test.each(['٧٠', '７０', '1e15', '1e308'])('%s never throws', (text) => {
    expect(() => formats(Number(text))).not.toThrow();
  });
});

describe('rounding a huge value', () => {
  test('stays finite when scaling for a decimal place would overflow', () => {
    expect(kgToDisplay(1e308, 'kg')).toBe(1e308);
    expect(kgToDisplay(Number.MAX_VALUE, 'kg')).toBe(Number.MAX_VALUE);
  });
});
