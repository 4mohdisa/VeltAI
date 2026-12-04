import { formatWeight } from '@/lib/units';

test.each([
  [-0.04, 'kg', '0 kg'],
  [-0.01, 'kg', '0 kg'],
  [-0.02, 'lb', '0 lb'],
  [-0.2, 'kg', '-0.2 kg'],
] as const)('formatWeight(%p, %p) → %p with no negative zero', (kg, unit, expected) => {
  expect(formatWeight(kg, unit)).toBe(expected);
});
