// PHASE4_ROWS.md row 31, hunt round 981: property tests on the unit conversions
// (src/lib/units.ts) and the calorie and macro split (src/lib/onboarding/deriveTargets.ts),
// over the inputs onboarding and the targets sheet accept: age 13 to 120, height 100 to
// 250 cm, weight 30 to 300 kg (src/lib/stores/onboarding.ts) and a calorie target from the
// sex's floor to CALORIE_TARGET_MAX (src/lib/settings/store.ts).
import type { ActivityLevel, Goal, Sex } from '@/lib/types';
import { calorieFloor, deriveTargets, type DeriveInput } from '@/lib/onboarding/deriveTargets';
import { CALORIE_TARGET_MAX } from '@/lib/settings/store';
import {
  cmToFeetInches,
  displayToG,
  displayToKcal,
  displayToKg,
  feetInchesToCm,
  gToDisplay,
  kcalToDisplay,
  kgToDisplay,
} from '@/lib/units';
import { pickFrom, type Pick } from './helpers/seededPick';

const SEEDS = [1, 981, 20261203];
const RUNS = 300;
const EPS = 1e-9;

/** from to to in steps of step, both ends included. */
const range = (from: number, to: number, step: number) =>
  Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);

const KG = range(30, 300, 0.01);
const CM = range(100, 250, 0.1);
const AGES = range(13, 120, 1);
const GRAMS = range(0, 2000, 0.1);
const KCAL = range(0, 10000, 1);
const SEXES: Sex[] = ['male', 'female', 'other'];
const ACTIVITY: ActivityLevel[] = ['sedentary', 'light', 'moderate', 'very_active'];
const GOALS: Goal[] = ['lose', 'muscle', 'eat_healthier', 'track'];

/** kcal the split's own grams carry: 4 per g of protein and carbs, 9 per g of fat. */
const macroKcal = ({ protein, carbs, fat }: { protein: number; carbs: number; fat: number }) =>
  protein * 4 + carbs * 4 + fat * 9;

/** Carbs absorb the rounding of protein and fat, so only their own half gram is left. */
const SPLIT_BAND = 2;

function body(pick: Pick): DeriveInput {
  return {
    age: pick(AGES),
    sex: pick(SEXES),
    height_cm: pick(CM),
    weight_kg: pick(KG),
    activity_level: pick(ACTIVITY),
    goal: pick(GOALS),
  };
}

const isCount = (n: number) => Number.isFinite(n) && n >= 0;

describe.each(SEEDS)('seed %i', (seed) => {
  test('weight in kg and lb comes back within its rounding, never NaN or negative', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const kg = pick(KG);
      const shown = kgToDisplay(kg, 'kg');
      const lb = kgToDisplay(kg, 'lb');
      expect([kg, shown, lb].every(isCount)).toBe(true);
      expect({ kg, off: Math.abs(displayToKg(shown, 'kg') - kg) <= 0.05 + EPS }).toEqual({ kg, off: true });
      expect({ kg, off: Math.abs(displayToKg(lb, 'lb') - kg) <= 0.05 / 2.2046226218 + EPS }).toEqual({ kg, off: true });
    }
  });

  test('height in ft and in comes back within half an inch, with 0 to 11 inches', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const cm = pick(CM);
      const { feet, inches } = cmToFeetInches(cm);
      expect({ cm, whole: Number.isInteger(feet) && Number.isInteger(inches) && inches >= 0 && inches <= 11 }).toEqual({
        cm,
        whole: true,
      });
      expect({ cm, off: Math.abs(feetInchesToCm(feet, inches) - cm) <= 1.27 + EPS }).toEqual({ cm, off: true });
    }
  });

  test('food mass in g and oz comes back within its rounding, never NaN or negative', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const g = pick(GRAMS);
      const shown = gToDisplay(g, 'g');
      const oz = gToDisplay(g, 'oz');
      expect([shown, oz].every(isCount)).toBe(true);
      expect({ g, off: Math.abs(displayToG(shown, 'g') - g) <= 0.5 + EPS }).toEqual({ g, off: true });
      expect({ g, off: Math.abs(displayToG(oz, 'oz') - g) <= 0.05 * 28.349523125 + EPS }).toEqual({ g, off: true });
    }
  });

  test('energy in kcal and kJ comes back within its rounding, never NaN or negative', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const kcal = pick(KCAL) + pick([0, 0.25, 0.5, 0.75]);
      const shown = kcalToDisplay(kcal, 'kcal');
      const kj = kcalToDisplay(kcal, 'kJ');
      expect([shown, kj].every(isCount)).toBe(true);
      expect({ kcal, off: Math.abs(displayToKcal(shown, 'kcal') - kcal) <= 0.5 + EPS }).toEqual({ kcal, off: true });
      expect({ kcal, off: Math.abs(displayToKcal(kj, 'kJ') - kcal) <= 0.5 / 4.184 + EPS }).toEqual({ kcal, off: true });
    }
  });

  test('derived targets are whole, never negative, and the macros carry the calories within 2 kcal', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const input = body(pick);
      const targets = deriveTargets(input)!;
      expect({ input, whole: Object.values(targets).every((n) => Number.isInteger(n) && n >= 0) }).toEqual({ input, whole: true });
      expect({ input, floor: targets.calories >= calorieFloor(input.sex) }).toEqual({ input, floor: true });
      expect({ input, off: Math.abs(macroKcal(targets) - targets.calories) <= SPLIT_BAND }).toEqual({ input, off: true });
    }
  });

  test('a chosen target the protein fits in: the macros carry it within 2 kcal', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const input = body(pick);
      const proteinKcal = Math.round(input.weight_kg * (input.goal === 'muscle' ? 2 : 1.8)) * 4;
      const from = Math.max(calorieFloor(input.sex), Math.ceil(proteinKcal / 0.75) + 10);
      const calorie_target = pick(range(from, CALORIE_TARGET_MAX, 1));
      const targets = deriveTargets({ ...input, calorie_target })!;
      expect({ input, calorie_target, off: Math.abs(macroKcal(targets) - calorie_target) <= SPLIT_BAND }).toEqual({
        input,
        calorie_target,
        off: true,
      });
    }
  });
});

// Found in this round, not fixed: the split mirrors backend/internal/goals/derive.go, so it
// changes on both sides at once. A heavy body on a low chosen target gets more protein than
// the target holds; carbs stop at 0 and the macros carry more than the calories shown.
test.failing('a 300 kg muscle goal on a 1500 kcal target: the macros carry the target within 2 kcal', () => {
  const targets = deriveTargets({
    age: 30,
    sex: 'male',
    height_cm: 180,
    weight_kg: 300,
    activity_level: 'sedentary',
    goal: 'muscle',
    calorie_target: 1500,
  })!;
  expect(Math.abs(macroKcal(targets) - 1500)).toBeLessThanOrEqual(SPLIT_BAND);
});
