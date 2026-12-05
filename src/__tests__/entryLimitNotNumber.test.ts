// Row 31, round 1418: an entry total that is not a number (a missing server figure
// reads as NaN once scaled) was refused with the "too large" message, which tells the
// user to lower an amount that has no value at all. It now gets its own message.
import { entryLimitMessage } from '@/lib/food/entryLimits';
import en from '@/lib/i18n/locales/en.json';

const ZERO = { calories: 0, protein: 0, carbs: 0, fat: 0 };

test.each(['calories', 'protein', 'carbs', 'fat', 'fibre', 'quantity'])('%s that is not a number gets the not-a-number message', (field) => {
  expect(entryLimitMessage({ ...ZERO, [field]: Number.NaN })).toBe('labelScan.amountNotNumber');
});

test('an infinite total is still too large, and a negative one still negative', () => {
  expect(entryLimitMessage({ ...ZERO, calories: Infinity })).toBe('labelScan.amountTooLarge');
  expect(entryLimitMessage({ ...ZERO, calories: -Infinity })).toBe('labelScan.amountNegative');
});

test('the not-a-number message has English text', () => {
  expect(en.labelScan.amountNotNumber).toMatch(/\S/);
});
