// bodyFromOnboarding maps the stored onboarding goal through goalTypeOf, the
// one goal mapping (src/lib/goals/derive.ts). Before, only lose and muscle were
// mapped, so a maintain or eat healthier user fell back to the store's 'lose'.
import type { Onboarding } from '@/lib/api';
import { bodyFromOnboarding } from '@/lib/data/hooks';

const onboarding = (goal: string | null): Onboarding => ({
  completed: true,
  age: 30,
  sex: 'male',
  height: 178,
  height_unit: 'cm',
  weight: 82,
  weight_unit: 'kg',
  activity_level: 'moderate',
  goal,
});

test.each([
  ['lose', 'lose'],
  ['muscle', 'muscle'],
  ['track', 'consistency'],
  ['eat_healthier', 'eat-better'],
])('a stored %s goal maps to %s', (stored, expected) => {
  expect(bodyFromOnboarding(onboarding(stored)).goal).toBe(expected);
});

test.each([['maintain'], [null]])('a %s goal is left unset, so the store keeps its own', (stored) => {
  expect(bodyFromOnboarding(onboarding(stored))).not.toHaveProperty('goal');
});

test('the other fields are unchanged by the goal mapping', () => {
  expect(bodyFromOnboarding(onboarding('track'))).toEqual({
    weightKg: 82,
    heightCm: 178,
    age: 30,
    sex: 'male',
    activityLevel: 'moderate',
    goal: 'consistency',
  });
});

// Unit paths. kg and cm used as stored are pinned by the test above.
const body = (fields: Partial<Onboarding>) => bodyFromOnboarding({ ...onboarding(null), ...fields });

test('a weight stored in lb is converted to kg', () => {
  expect(body({ weight: 180, weight_unit: 'lb' }).weightKg).toBeCloseTo(180 * 0.453592);
});

test('a height stored in inches is converted to cm', () => {
  expect(body({ height: 70, height_unit: 'in' }).heightCm).toBeCloseTo(70 * 2.54);
});

test('a null unit uses the stored weight and height as kg and cm', () => {
  expect(body({ weight_unit: null, height_unit: null })).toMatchObject({ weightKg: 82, heightCm: 178 });
});

test.each([
  ['weight', 'weightKg'],
  ['height', 'heightCm'],
])('a null %s is left out of the result', (field, key) => {
  expect(body({ [field]: null })).not.toHaveProperty(key);
});

test('no onboarding row gives an empty object', () => {
  expect(bodyFromOnboarding(null)).toEqual({});
});
