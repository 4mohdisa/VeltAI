import type { TFunction } from 'i18next';

import { formatHeight, formatVolume, spokenEnergy } from '@/lib/units';

const t = ((key: string) => key) as unknown as TFunction;

test.each([
  [-0.04, 'ml', '0 ml'],
  [-0.04, 'floz', '0 fl oz'],
  [-0.6, 'ml', '-1 ml'],
  [-5.9, 'floz', '-0.2 fl oz'],
] as const)('formatVolume(%p, %p) → %p with no negative zero', (ml, unit, expected) => {
  expect(formatVolume(ml, unit)).toBe(expected);
});

test.each([
  [-0.04, '0 cm'],
  [-0.6, '-1 cm'],
])('formatHeight(%p, cm) → %p with no negative zero', (cm, expected) => {
  expect(formatHeight(cm, 'cm')).toBe(expected);
});

test.each([
  [-0.04, 'kcal', '0 goals.caloriesSpoken'],
  [-0.04, 'kJ', '0 kJ'],
  [-0.6, 'kcal', '-1 goals.caloriesSpoken'],
  [-0.2, 'kJ', '-1 kJ'],
] as const)('spokenEnergy(%p, %p) → %p with no negative zero', (kcal, unit, expected) => {
  expect(spokenEnergy(kcal, unit, t)).toBe(expected);
});
