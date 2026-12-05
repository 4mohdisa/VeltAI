// Row 31, round 1424: property tests on the typed figures the label scan review saves
// (typedFigure and typedNumber in src/lib/food/customFoodValues.ts). A negative or
// unreadable macro used to save as 0; it now reaches the entry limit, which refuses it.
// 500 seeded inputs per property.
import { entryLimitMessage } from '@/lib/food/entryLimits';
import { typedFigure, typedNumber } from '@/lib/food/customFoodValues';
import { pickFrom, type Pick } from './helpers/seededPick';

const RUNS = 500;
const DIGITS = '0123456789'.split('');
const SPACES = ['', ' ', '  ', '\t'];
const ZERO = { calories: 0, protein: 0, carbs: 0, fat: 0 };
const MACROS = ['calories', 'protein', 'carbs', 'fat', 'fibre'] as const;

const digits = (pick: Pick, max: number) => Array.from({ length: pick([...Array(max).keys()].map((n) => n + 1)) }, () => pick(DIGITS)).join('');

/** A number of up to 9 whole digits and 2 decimals, typed with a point or a comma and padded. */
function typed(pick: Pick): { value: number; text: string } {
  const whole = digits(pick, 9);
  const decimals = pick([true, false]) ? digits(pick, 2) : '';
  const text = decimals ? `${whole}${pick(['.', ','])}${decimals}` : whole;
  return { value: Number(decimals ? `${whole}.${decimals}` : whole), text: `${pick(SPACES)}${text}${pick(SPACES)}` };
}

/** Text no figure can be read from: unicode digits, letters with digits, stray marks. */
function unreadable(pick: Pick): string {
  const n = digits(pick, 3);
  return pick([
    `${n}g`, `x${n}`, `${n}a${n}`, `1e${n}`, `${n} ${n}`, `${n}.${n}.${n}`, `--${n}`, `${n}-`, `+${n}`,
    '٥', '５', '۳٫۵', '½', 'abc', '.', ',', '-', 'NaN', 'Infinity', '0x1f',
  ]);
}

describe.each([1424, 2424])('seed %i', (seed) => {
  test('a valid figure, with a point or comma and spaces around it, reads as the same number', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const { value, text } = typed(pick);
      expect(typedNumber(text)).toBe(value);
      expect(typedFigure(text)).toBe(value);
    }
  });

  test('a negative figure stays negative and is refused as negative, never saved as 0', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const { value, text } = typed(pick);
      if (value === 0) continue;
      const figure = typedFigure(`${pick(SPACES)}-${text.trim()}`);
      expect(figure).toBe(-value);
      expect(entryLimitMessage({ ...ZERO, [pick(MACROS)]: figure })).toBe('labelScan.amountNegative');
    }
  });

  test('an unreadable figure is refused as not a number, never saved as 0', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const text = `${pick(SPACES)}${unreadable(pick)}${pick(SPACES)}`;
      expect(typedNumber(text)).toBeNull();
      expect(entryLimitMessage({ ...ZERO, [pick(MACROS)]: typedFigure(text) })).toBe('labelScan.amountNotNumber');
    }
  });

  test('a blank figure is 0, and a very large one is refused as too large', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      expect(typedFigure(pick(SPACES))).toBe(0);
      const large = `${pick(['2', '5', '9'])}${digits(pick, 2)}00000`;
      expect(entryLimitMessage({ ...ZERO, calories: typedFigure(large) })).toBe('labelScan.amountTooLarge');
    }
  });
});
