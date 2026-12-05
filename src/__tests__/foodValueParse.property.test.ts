// Row 31, round 1429: typed food figures (typedFigure in src/lib/food/customFoodValues.ts),
// as label scan and custom food save them, through the per-entry check
// (src/lib/food/entryLimits.ts). 500 seeded cases per property, per seed.
import { ENTRY_LIMITS, entryLimitMessage } from '@/lib/food/entryLimits';
import { typedFigure } from '@/lib/food/customFoodValues';
import { pickFrom, type Pick } from './helpers/seededPick';

const RUNS = 500;
const DIGITS = '0123456789'.split('');
const SPACES = ['', ' ', '\t'];
const BOUNDS = { calories: ENTRY_LIMITS.calories, protein: ENTRY_LIMITS.macroG, carbs: ENTRY_LIMITS.macroG, fat: ENTRY_LIMITS.macroG, fibre: ENTRY_LIMITS.macroG };
type Field = keyof typeof BOUNDS;
const FIELDS = Object.keys(BOUNDS) as Field[];
const ZERO = { calories: 0, protein: 0, carbs: 0, fat: 0 };
/** Marks no figure can hold: letters, signs, unicode digits and fractions. */
const NOT_DIGITS = ['a', 'e', 'E', 'x', 'g', '+', '٥', '５', '½', '#', '%', '/', '*', 'I', 'N'];

const figure = (field: Field, text: string) => ({ ...ZERO, [field]: typedFigure(text) });

/** A value from 0 to `bound` in hundredths, typed with a point or a comma and padded. */
function within(pick: Pick, bound: number): { value: number; text: string } {
  const hundredths = Math.floor(pick(Array.from({ length: 1001 }, (_, i) => i / 1000)) * bound * 100);
  const value = hundredths / 100;
  const [whole, decimals] = value.toFixed(2).split('.');
  const text = decimals === '00' ? whole : `${whole}${pick(['.', ','])}${decimals}`;
  return { value, text: `${pick(SPACES)}${text}${pick(SPACES)}` };
}

/** Digits with at least one mark no figure can hold, somewhere among them. */
function unreadable(pick: Pick): string {
  const chars = Array.from({ length: pick([0, 1, 2, 3, 4]) }, () => pick(DIGITS));
  chars.splice(pick([...Array(chars.length + 1).keys()]), 0, pick(NOT_DIGITS));
  return `${pick(SPACES)}${chars.join('')}${pick(SPACES)}`;
}

describe.each([1429, 2429, 3429])('seed %i', (seed) => {
  test('a finite value inside the entry limit is returned unchanged and taken', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const field = pick(FIELDS);
      const { value, text } = within(pick, BOUNDS[field]);
      expect(typedFigure(text)).toBe(value);
      expect(entryLimitMessage(figure(field, text))).toBeNull();
    }
  });

  test('a value above the entry limit is refused as too large', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const field = pick(FIELDS);
      const over = BOUNDS[field] + pick([0.01, 0.5, 1, 99, 1000, 999999]);
      expect(entryLimitMessage(figure(field, String(over)))).toBe('labelScan.amountTooLarge');
    }
  });

  test('a negative value is refused as negative', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const field = pick(FIELDS);
      const { value, text } = within(pick, BOUNDS[field]);
      if (value === 0) continue;
      expect(entryLimitMessage(figure(field, `-${text.trim()}`))).toBe('labelScan.amountNegative');
    }
  });

  test('a non-numeric or unreadable value is refused as not a number, never read as 0', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const field = pick(FIELDS);
      const text = unreadable(pick);
      expect(typedFigure(text)).not.toBe(0);
      expect(entryLimitMessage(figure(field, text))).toBe('labelScan.amountNotNumber');
    }
  });

  test('the same input always gives the same result', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const text = pick([within(pick, BOUNDS.calories).text, unreadable(pick), `-${within(pick, 10).text.trim()}`, '']);
      expect(Object.is(typedFigure(text), typedFigure(text))).toBe(true);
    }
  });
});
