import { formatEnergy, formatMass } from '@/lib/units';

test.each([
  [-0.04, 'g', '0 g'],
  [-0.2, 'g', '0 g'],
  [-0.04, 'oz', '0 oz'],
  [-0.6, 'g', '-1 g'],
  [-5.67, 'oz', '-0.2 oz'],
] as const)('formatMass(%p, %p) → %p with no negative zero', (g, unit, expected) => {
  expect(formatMass(g, unit)).toBe(expected);
});

test.each([
  [-0.04, 'kcal', '0 kcal'],
  [-0.2, 'kcal', '0 kcal'],
  [-0.04, 'kJ', '0 kJ'],
  [-0.6, 'kcal', '-1 kcal'],
  [-0.2, 'kJ', '-1 kJ'],
] as const)('formatEnergy(%p, %p) → %p with no negative zero', (kcal, unit, expected) => {
  expect(formatEnergy(kcal, unit)).toBe(expected);
});
