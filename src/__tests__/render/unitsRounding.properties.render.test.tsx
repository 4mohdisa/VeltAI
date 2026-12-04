// PHASE4_ROWS.md row 31, hunt round 1288: seeded property tests on weight display
// rounding. Values are drawn on a whole-number grid (0.01 kg, 1 kg of training
// volume) so the expected rounding is plain integer arithmetic, half rounding up:
// a half-down result (1.15 shown as 1.1) fails. kg to lb and back stays within one
// display step, and no shown text is NaN, Infinity or -0. en (en-AU separators).
import { formatVolume as formatTrainingVolume } from '@/components/gym/MuscleChart';
import { displayToKg, formatWeight, kgToDisplay } from '@/lib/units';
import { pickFrom } from '../helpers/seededPick';

const SEED = 1288;
const RUNS = 2000;
const THOUSAND = Array.from({ length: 1000 }, (_, i) => i);

/** RUNS seeded whole numbers from 0 to 999,999, the same every run. */
function wholeNumbers(seed: number, max: number): number[] {
  const pick = pickFrom(seed);
  return Array.from({ length: RUNS }, () => (pick(THOUSAND) * 1000 + pick(THOUSAND)) % (max + 1));
}

/** Integer half-up to tenths of `per`: 1150 with per 1000 is 12 tenths. */
const halfUpTenths = (n: number, per: number) => Math.floor((n * 10 + per / 2) / per);

const BAD_TEXT = /NaN|Infinity|^-0(?![.\d])|^-0\.0+(?!\d)/;
const read = (text: string) => Number(text.replace(/,/g, '').replace(/[^\d.-]/g, ''));

describe('weight in kg', () => {
  const hundredths = wholeNumbers(SEED, 50000);

  test('shows to one decimal, half rounding up, never NaN, Infinity or -0', () => {
    for (const h of hundredths) {
      const text = formatWeight(h / 100, 'kg');
      expect([h, BAD_TEXT.test(text)]).toEqual([h, false]);
      expect([h, read(text)]).toEqual([h, halfUpTenths(h, 100) / 10]);
    }
  });

  test('kg to lb and back stays within one lb display step', () => {
    const step = displayToKg(0.1, 'lb');
    for (const h of hundredths) {
      const kg = h / 100;
      const back = displayToKg(kgToDisplay(kg, 'lb'), 'lb');
      expect([h, Math.abs(back - kg) <= step]).toEqual([h, true]);
    }
  });

  test('lb shows within half a display step of the stored weight, never NaN, Infinity or -0', () => {
    const kgPerLb = displayToKg(1, 'lb');
    for (const h of hundredths) {
      const text = formatWeight(h / 100, 'lb');
      expect([h, BAD_TEXT.test(text)]).toEqual([h, false]);
      expect([h, Math.abs(read(text) - h / 100 / kgPerLb) <= 0.05 + 1e-9]).toEqual([h, true]);
    }
  });
});

describe('training volume', () => {
  const volumes = wholeNumbers(SEED + 1, 999999);

  test('from 1,000 shows thousands to one decimal, half rounding up', () => {
    for (const v of volumes.filter((n) => n >= 1000)) {
      expect([v, formatTrainingVolume(v)]).toEqual([v, `${(halfUpTenths(v, 1000) / 10).toFixed(1)}k`]);
    }
  });

  test('never shows NaN, Infinity or -0', () => {
    for (const v of volumes) expect([v, BAD_TEXT.test(formatTrainingVolume(v))]).toEqual([v, false]);
  });
});

describe('round 1292: a volume just under 1,000', () => {
  test.each([
    [999.4, '999'],
    [999.5, '1.0k'],
    [999.6, '1.0k'],
    [1000, '1.0k'],
  ])('%p shows %p, never 1000', (volume, shown) => {
    expect(formatTrainingVolume(volume)).toBe(shown);
  });
});
