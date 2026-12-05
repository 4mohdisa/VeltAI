// Row 31, round 1484: property tests on the parser the label scan review saves through
// (typedNumber and typedFigure in src/lib/food/customFoodValues.ts; the label itself is
// read on the server). One mixed generator: points, decimal commas, thousands separators,
// signs, blanks and very long digit runs. A figure the entry limit takes is never NaN,
// negative or Infinity; anything else is refused. Per-form cases are in
// labelScanAmount.property.test.ts and customFoodParse.property.test.ts.
import { entryLimitMessage } from '@/lib/food/entryLimits';
import { typedFigure, typedNumber } from '@/lib/food/customFoodValues';
import { pickFrom, type Pick } from './helpers/seededPick';

const RUNS = 300;
const DIGITS = '0123456789'.split('');
const ZERO = { calories: 0, protein: 0, carbs: 0, fat: 0 };

const digits = (pick: Pick, max: number) =>
  Array.from({ length: pick([...Array(max).keys()].map((n) => n + 1)) }, () => pick(DIGITS)).join('');

/** One label-like figure, in any of the forms a person or a pasted label might type. */
function labelFigure(pick: Pick): string {
  const whole = digits(pick, 5);
  const decimals = digits(pick, 2);
  const body = pick([
    whole,
    `${whole}.${decimals}`,
    `${whole},${decimals}`,
    `${digits(pick, 3)},${digits(pick, 3)}`,
    `${digits(pick, 3)},${digits(pick, 3)}.${decimals}`,
    `${digits(pick, 3)} ${digits(pick, 3)}`,
    `.${decimals}`,
    `${whole}.`,
    '',
    '9'.repeat(400),
  ]);
  return `${pick(['', ' ', '\t'])}${pick(['', '', '-', '+', '--'])}${body}${pick(['', ' ', 'g', ' kcal'])}`;
}

describe.each([1484, 2484])('seed %i', (seed) => {
  test('a figure the entry limit takes is a finite number of 0 or more; every other figure is refused', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const text = labelFigure(pick);
      const value = typedFigure(text);
      const refused = entryLimitMessage({ ...ZERO, calories: value });
      if (refused == null) {
        expect(Number.isFinite(value)).toBe(true);
        expect(value).toBeGreaterThanOrEqual(0);
      } else if (Number.isNaN(value)) {
        expect(refused).toBe('labelScan.amountNotNumber');
      } else if (value < 0) {
        expect(refused).toBe('labelScan.amountNegative');
      } else {
        expect(refused).toBe('labelScan.amountTooLarge');
      }
    }
  });

  test('the same text always reads as the same figure', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const text = labelFigure(pick);
      expect(typedFigure(text)).toBe(typedFigure(text));
      expect(typedNumber(text)).toBe(typedNumber(text));
    }
  });

  test('a typed minus is kept and refused as negative, never read as 0 or as the number without it', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const n = `${digits(pick, 4)}${pick(['', `.${digits(pick, 2)}`, `,${digits(pick, 2)}`])}`;
      const value = typedFigure(`-${n}`);
      if (Object.is(value, -0)) continue;
      expect(value).toBeLessThan(0);
      expect(entryLimitMessage({ ...ZERO, protein: value })).toBe('labelScan.amountNegative');
    }
  });

  test('a plus sign, a doubled minus, a unit or a space inside the number is unreadable and refused', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const n = digits(pick, 4);
      const text = pick([`+${n}`, `--${n}`, `${n}g`, `${n} kcal`, `${n} ${digits(pick, 3)}`, `${n}.${n}.${n}`]);
      expect(typedNumber(text)).toBeNull();
      expect(entryLimitMessage({ ...ZERO, fat: typedFigure(text) })).toBe('labelScan.amountNotNumber');
    }
  });

  test('a blank figure is 0 and taken', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const text = pick(['', ' ', '  ', '\t']);
      expect(typedFigure(text)).toBe(0);
      expect(typedNumber(text)).toBeNull();
    }
  });
});

// Pinned, not changed: the comma is the decimal point here, so a thousands separator is
// read as one ("1,000" is 1), and a comma with a point after it is unreadable. Parked as
// the '1,000' parsing item in loop/NOTES_phase4.md.
test.each([
  ['1,000', 1],
  ['12,500', 12.5],
  ['1,000.5', null],
  ['1 000', null],
])('pinned: %j reads as %p', (text, expected) => {
  expect(typedNumber(text)).toBe(expected);
});

// Pinned: a digit run too long for a double reads as Infinity, which the entry limit
// refuses as too large. Parked as "Decimal entries of 400+ digits"; the screen caps
// typing at 6 characters.
test('a 400-digit figure reads as Infinity and is refused as too large', () => {
  const value = typedFigure('9'.repeat(400));
  expect(value).toBe(Infinity);
  expect(entryLimitMessage({ ...ZERO, calories: value })).toBe('labelScan.amountTooLarge');
});
