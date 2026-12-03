// PHASE4_ROWS.md row 31, hunt round 1035: property tests on src/lib/units.ts over the
// ranges a user can log (body weight to 500 kg, height to 300 cm, energy to 20,000 kcal).
// Round trips land within half a display step, nothing is negative, and a larger input
// never shows smaller. Typed text, Unicode digits and huge values are parked (NOTES) and
// left out here.
import {
  cmToFeetInches,
  displayToKcal,
  displayToKg,
  feetInchesToCm,
  kcalToDisplay,
  kgToDisplay,
} from '@/lib/units';
import { pickFrom } from './helpers/seededPick';

const SEED = 1035;
const RUNS = 500;
const THOUSAND = Array.from({ length: 1000 }, (_, i) => i);

/** RUNS seeded values from 0 to max, to six significant digits. */
function values(max: number): number[] {
  const pick = pickFrom(SEED);
  return Array.from({ length: RUNS }, () => ((pick(THOUSAND) * 1000 + pick(THOUSAND)) / 1e6) * max);
}

const totalInches = (cm: number) => {
  const { feet, inches } = cmToFeetInches(cm);
  return feet * 12 + inches;
};

/** Each conversion over its range, the way back, and the distance a round trip may land
 *  from where it started: half a display step. kJ starts on the display side, since kcal
 *  is what the app stores and kJ what it shows. */
const CASES = [
  { name: 'kg to lb', max: 500, to: (v: number) => kgToDisplay(v, 'lb'), back: (d: number) => displayToKg(d, 'lb'), allowed: displayToKg(0.05, 'lb') },
  { name: 'cm to in', max: 300, to: totalInches, back: (d: number) => feetInchesToCm(0, d), allowed: feetInchesToCm(0, 0.5) },
  { name: 'kJ to kcal', max: 20000, to: (v: number) => displayToKcal(v, 'kJ'), back: (d: number) => kcalToDisplay(d, 'kJ'), allowed: 0.5 },
];

const EPS = 1e-9;

describe.each(CASES)('$name', ({ max, to, back, allowed }) => {
  test('converts there and back within half a display step', () => {
    for (const v of values(max)) {
      expect({ v, ok: Math.abs(back(to(v)) - v) <= allowed + EPS }).toEqual({ v, ok: true });
    }
  });

  test('is never negative, and a larger input never converts smaller, either way', () => {
    const sorted = [0, ...values(max)].sort((a, b) => a - b);
    sorted.forEach((v, i) => {
      const prev = sorted[i - 1];
      const ok = to(v) >= 0 && back(to(v)) >= 0 && (i === 0 || (to(v) >= to(prev) && back(to(v)) >= back(to(prev))));
      expect({ v, ok }).toEqual({ v, ok: true });
    });
  });
});
