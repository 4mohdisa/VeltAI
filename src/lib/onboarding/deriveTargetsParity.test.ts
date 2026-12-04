// Row 31, round 1285: six fixed cases for deriveTargets, with the same expected
// outputs as TestDeriveGoalsMatchesAppTable in the backend goals package, so the
// onboarding preview and the saved targets agree. deriveTargets takes cm and kg;
// the imperial rows convert with the backend's factors (2.54 cm/in, 0.453592 kg/lb).
import { deriveTargets, type DeriveInput, type MacroTargets } from '@/lib/onboarding/deriveTargets';

const IN_TO_CM = 2.54;
const LB_TO_KG = 0.453592;

const CASES: [string, DeriveInput, MacroTargets][] = [
  ['male metric sedentary lose', { age: 35, sex: 'male', height_cm: 180, weight_kg: 85, activity_level: 'sedentary', goal: 'lose' }, { calories: 1770, protein: 153, carbs: 179, fat: 49, fibre: 25 }],
  ['female metric moderate muscle', { age: 28, sex: 'female', height_cm: 165, weight_kg: 60, activity_level: 'moderate', goal: 'muscle' }, { calories: 2310, protein: 120, carbs: 314, fat: 64, fibre: 32 }],
  ['male imperial light eat_healthier', { age: 40, sex: 'male', height_cm: 70 * IN_TO_CM, weight_kg: 180 * LB_TO_KG, activity_level: 'light', goal: 'eat_healthier' }, { calories: 2380, protein: 147, carbs: 300, fat: 66, fibre: 33 }],
  ['female imperial moderate track', { age: 30, sex: 'female', height_cm: 64 * IN_TO_CM, weight_kg: 140 * LB_TO_KG, activity_level: 'moderate', goal: 'track' }, { calories: 2080, protein: 114, carbs: 276, fat: 58, fibre: 29 }],
  ['male metric light muscle', { age: 50, sex: 'male', height_cm: 175, weight_kg: 78, activity_level: 'light', goal: 'muscle' }, { calories: 2490, protein: 156, carbs: 311, fat: 69, fibre: 35 }],
  ['female at the calorie floor', { age: 60, sex: 'female', height_cm: 150, weight_kg: 45, activity_level: 'sedentary', goal: 'lose' }, { calories: 1200, protein: 81, carbs: 145, fat: 33, fibre: 25 }],
];

test.each(CASES)('%s matches the backend', (_name, input, want) => {
  expect(deriveTargets(input)).toEqual(want);
});
