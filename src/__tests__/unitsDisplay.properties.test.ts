// PHASE4_ROWS.md row 31, hunt round 986: property tests on what src/lib/units.ts shows.
// unitsMacros.properties.test.ts covers the round trips; this covers the display side in
// en (en-AU separators): a shown value saved back shows the same again, the formatted text
// reads back to the shown value with at most one decimal, and nothing shown is NaN,
// Infinity or negative. Typed text parsing (1,234, 70abc, a pasted -5) is Isa's and not here.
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
  type EnergyUnit,
  type MassUnit,
  type WeightUnit,
} from '@/lib/units';
import { pickFrom, type Pick } from './helpers/seededPick';

const SEED = 986;
const RUNS = 500;

/** Zero, tiny, huge and the rounding boundaries, then many seeded values in a range. */
const EDGES = [0, 0.001, 0.04, 0.05, 0.05000001, 0.5, 1.05, 1.15, 1.25, 2.5, 70.05, 70.45, 70.5, 99.95, 1e6, 1e7];
const STEPS = [1, 0.1, 0.01, 0.001];

function values(pick: Pick, max: number): number[] {
  const random = Array.from({ length: RUNS }, () => {
    const step = pick(STEPS);
    return Math.round((pick([0, 0.37, 0.5, 0.91]) + pick(Array.from({ length: 1000 }, (_, i) => i))) * (max / 1000) / step) * step;
  });
  return [...EDGES, ...random];
}

const isShown = (n: number) => Number.isFinite(n) && n >= 0;

/** The number in an en-AU text: grouping commas dropped, the point kept. */
const readBack = (text: string, unit: string) => {
  expect(text.endsWith(` ${unit}`)).toBe(true);
  const digits = text.slice(0, -unit.length - 1);
  expect(digits).toMatch(/^\d{1,3}(,\d{3})*(\.\d)?$/);
  return Number(digits.replace(/,/g, ''));
};

describe.each(['kg', 'lb'] as WeightUnit[])('weight in %s', (unit) => {
  test('a shown value saved back shows the same, and reads back from its text', () => {
    for (const kg of values(pickFrom(SEED), 300)) {
      const shown = kgToDisplay(kg, unit);
      expect({ kg, ok: isShown(shown) }).toEqual({ kg, ok: true });
      expect({ kg, again: kgToDisplay(displayToKg(shown, unit), unit) }).toEqual({ kg, again: shown });
      expect({ kg, read: readBack(formatWeight(kg, unit), unit) }).toEqual({ kg, read: shown });
    }
  });
});

describe.each(['g', 'oz'] as MassUnit[])('food mass in %s', (unit) => {
  test('a shown value saved back shows the same, and reads back from its text', () => {
    for (const g of values(pickFrom(SEED), 2000)) {
      const shown = gToDisplay(g, unit);
      expect({ g, ok: isShown(shown) }).toEqual({ g, ok: true });
      expect({ g, again: gToDisplay(displayToG(shown, unit), unit) }).toEqual({ g, again: shown });
      expect({ g, read: readBack(formatMass(g, unit), unit) }).toEqual({ g, read: shown });
    }
  });
});

describe.each(['kcal', 'kJ'] as EnergyUnit[])('energy in %s', (unit) => {
  test('a shown value saved back shows the same, and reads back from its whole number text', () => {
    for (const kcal of values(pickFrom(SEED), 10000)) {
      const shown = kcalToDisplay(kcal, unit);
      expect({ kcal, ok: isShown(shown) && Number.isInteger(shown) }).toEqual({ kcal, ok: true });
      expect({ kcal, again: kcalToDisplay(displayToKcal(shown, unit), unit) }).toEqual({ kcal, again: shown });
      expect({ kcal, read: readBack(formatEnergy(kcal, unit), unit) }).toEqual({ kcal, read: shown });
    }
  });
});

describe('height', () => {
  test('ft and in saved back show the same, with whole feet and 0 to 11 inches', () => {
    for (const cm of values(pickFrom(SEED), 250)) {
      const shown = cmToFeetInches(cm);
      const whole = Number.isInteger(shown.feet) && Number.isInteger(shown.inches) && shown.feet >= 0;
      expect({ cm, ok: whole && shown.inches >= 0 && shown.inches <= 11 }).toEqual({ cm, ok: true });
      expect({ cm, again: cmToFeetInches(feetInchesToCm(shown.feet, shown.inches)) }).toEqual({ cm, again: shown });
      expect({ cm, text: formatHeight(cm, 'ftin') }).toEqual({ cm, text: `${shown.feet} ft ${shown.inches} in` });
    }
  });

  test('cm shows as a whole number that reads back within half a centimetre', () => {
    for (const cm of values(pickFrom(SEED), 250)) {
      const read = readBack(formatHeight(cm, 'cm'), 'cm');
      expect({ cm, ok: Number.isInteger(read) && Math.abs(read - cm) <= 0.5 }).toEqual({ cm, ok: true });
    }
  });
});
