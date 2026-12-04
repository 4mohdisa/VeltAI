import { formatCalories, formatNumber } from '@/lib/formatting';
import i18n from '@/lib/i18n';

test.each([
  [-0.04, '0'],
  [-0.6, '-1'],
])('formatNumber(%p) → %p with no negative zero', (value, expected) => {
  expect(formatNumber(value)).toBe(expected);
});

test.each([
  [-0.04, '0'],
  [-0.6, '-1'],
])('formatCalories(%p) → %p kcal with no negative zero', (kcal, number) => {
  expect(formatCalories(kcal)).toBe(`${number} ${i18n.t('dashboard.kcal')}`);
});
