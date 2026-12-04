// PHASE4_ROWS.md row 31, hunt round 1310: seeded property tests on unit
// conversion and display rounding over signed values (unitsRounding covers
// 0 and up). Values are hundredths from -1,000 to 1,000, the same every run.
import { formatNumber } from '@/lib/formatting';
import {
  displayToG,
  displayToKcal,
  displayToKg,
  formatEnergy,
  formatHeight,
  formatMass,
  formatVolume,
  formatWeight,
  kgToDisplay,
} from '@/lib/units';
import { pickFrom } from './helpers/seededPick';

const SEED = 1310;
const RUNS = 1000;
const THOUSAND = Array.from({ length: 1000 }, (_, i) => i);

const pick = pickFrom(SEED);
const values = Array.from({ length: RUNS }, () => (((pick(THOUSAND) * 1000 + pick(THOUSAND)) % 200001) - 100000) / 100);

const read = (text: string) => Number(text.replace(/,/g, '').replace(/[^\d.-]/g, ''));
const MINUS_ZERO = /(^|\D)-0(?![.\d]*[1-9])/;
const EPS = 1e-9;

test('kg to display and back stays within half a display step', () => {
  for (const kg of values) {
    expect([kg, Math.abs(displayToKg(kgToDisplay(kg, 'kg'), 'kg') - kg) <= 0.05 + EPS]).toEqual([kg, true]);
    expect([kg, Math.abs(displayToKg(kgToDisplay(kg, 'lb'), 'lb') - kg) <= displayToKg(0.05, 'lb') + EPS]).toEqual([
      kg,
      true,
    ]);
  }
});

test('no formatter ever shows -0', () => {
  for (const v of [...values, ...values.map((x) => x / 1000)]) {
    const texts = [
      formatWeight(v, 'kg'),
      formatWeight(v, 'lb'),
      formatMass(v, 'g'),
      formatMass(v, 'oz'),
      formatEnergy(v, 'kcal'),
      formatEnergy(v, 'kJ'),
      formatVolume(v, 'ml'),
      formatVolume(v, 'floz'),
      formatHeight(v, 'cm'),
      formatNumber(v),
    ];
    expect([v, texts.filter((t) => MINUS_ZERO.test(t))]).toEqual([v, []]);
  }
});

test('whole-number displays are within half a unit of the input', () => {
  for (const v of values) {
    const off = [
      Math.abs(displayToG(read(formatMass(v, 'g')), 'g') - v),
      Math.abs(read(formatEnergy(v, 'kcal')) - v),
      Math.abs(displayToKcal(read(formatEnergy(v, 'kJ')), 'kJ') - v) / displayToKcal(1, 'kJ'),
      Math.abs(read(formatVolume(v, 'ml')) - v),
      Math.abs(read(formatHeight(v, 'cm')) - v),
      Math.abs(read(formatNumber(v)) - v),
    ];
    expect([v, off.every((d) => d <= 0.5 + EPS)]).toEqual([v, true]);
  }
});

test('lb shows at most one decimal', () => {
  for (const kg of values) {
    expect([kg, /^-?[\d,]+(\.\d)? lb$/.test(formatWeight(kg, 'lb'))]).toEqual([kg, true]);
  }
});
