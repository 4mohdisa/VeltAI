// Row 31, round 1422: property tests on the custom food form's parser
// (src/lib/food/customFoodValues.ts). A typed negative used to be saved as 0 and
// unreadable fibre text as 0 g; 500 seeded inputs per property.
import { entryLimitMessage } from '@/lib/food/entryLimits';
import { customFoodValues, type CustomFoodFields } from '@/lib/food/customFoodValues';
import en from '@/lib/i18n/locales/en.json';
import { pickFrom, type Pick } from './helpers/seededPick';

const RUNS = 500;
const MACROS = ['protein', 'carbs', 'fat', 'fibre'] as const;
const BLANK: CustomFoodFields = { calories: '100', protein: '', carbs: '', fat: '', fibre: '' };
const DIGITS = '0123456789'.split('');
const SPACES = ['', ' ', '  '];

/** A non-negative number of up to 4 whole digits and 2 decimals, and how it is typed. */
function typed(pick: Pick): { value: number; text: string } {
  const whole = Array.from({ length: pick([1, 2, 3, 4]) }, () => pick(DIGITS)).join('');
  const decimals = Array.from({ length: pick([0, 1, 2]) }, () => pick(DIGITS)).join('');
  const point = pick(['.', ',']);
  const text = decimals ? `${whole}${point}${decimals}` : whole;
  return { value: Number(decimals ? `${whole}.${decimals}` : whole), text: `${pick(SPACES)}${text}${pick(SPACES)}` };
}

/** Text no number can be read from. */
const UNREADABLE = ['abc', 'g', 'n/a', '?', '.', ',', '-', '1.2.3', '1,2,3', '--1', '1-', '4g', 'x5', '½', 'one'];
const unreadable = (pick: Pick) => `${pick(SPACES)}${pick(UNREADABLE)}${pick(SPACES)}`;

describe.each([1422, 2422])('seed %i', (seed) => {
  test('a typed negative macro is kept as typed and refused as negative, never saved as 0', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const { value, text } = typed(pick);
      if (value === 0) continue;
      const field = pick(MACROS);
      const values = customFoodValues({ ...BLANK, [field]: `-${text.trim()}` });
      expect(values[field]).toBe(-value);
      expect(entryLimitMessage(values)).toBe('labelScan.amountNegative');
    }
    expect(en.labelScan.amountNegative).toMatch(/\S/);
  });

  test('unreadable fibre text is left unknown, never saved as 0 g', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) expect(customFoodValues({ ...BLANK, fibre: unreadable(pick) })).not.toHaveProperty('fibre');
  });

  test('a valid number round-trips in every field', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const { value, text } = typed(pick);
      const field = pick(['calories', ...MACROS] as const);
      expect(customFoodValues({ ...BLANK, [field]: text })[field]).toBe(value);
    }
  });
});
