// PHASE4_ROWS.md row 31, round 1278: property tests for the calorie safety floor
// (guideline 1.4.1). A derived target never falls below calorieFloor(sex). The goal screens
// (src/app/onboarding/targets.tsx, src/app/profile/goals.tsx) refuse a typed number below the
// floor with the check clampCalories(x) !== x; at the floor, clampCalories in
// src/lib/settings/store.ts only raises a value, as a backstop. Every number is finite and rounded the way the code rounds;
// the same inputs always give the same output. Seeded, so a failure replays.
import { calorieFloor, deriveTargets, type DeriveInput } from '@/lib/onboarding/deriveTargets';
import { CALORIE_TARGET_MAX, clampCalories } from '@/lib/settings/store';
import type { ActivityLevel, Goal, Sex } from '@/lib/types';
import { pickFrom } from '@/__tests__/helpers/seededPick';

const CASES = 1000;

/** mulberry32: a small seeded generator, so every run draws the same cases. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SEXES: Sex[] = ['male', 'female', 'other'];
const ACTIVITY: ActivityLevel[] = ['sedentary', 'light', 'moderate', 'very_active'];
const GOALS: Goal[] = ['lose', 'muscle', 'eat_healthier', 'track'];

function drawInput(rand: () => number): DeriveInput {
  const pick = <T>(xs: T[]): T => xs[Math.floor(rand() * xs.length)];
  return {
    age: 13 + Math.floor(rand() * 88),
    sex: pick(SEXES),
    height_cm: 120 + rand() * 100,
    weight_kg: 30 + rand() * 220,
    activity_level: pick(ACTIVITY),
    goal: pick(GOALS),
  };
}

test('a derived target is never below the floor, is finite, rounded to 10 and repeatable', () => {
  const rand = seeded(1278);
  for (let i = 0; i < CASES; i++) {
    const input = drawInput(rand);
    const out = deriveTargets(input);
    const context = JSON.stringify(input);
    expect([context, out.calories >= calorieFloor(input.sex)]).toEqual([context, true]);
    expect([context, out.calories % 10]).toEqual([context, 0]);
    for (const v of Object.values(out)) {
      expect([context, Number.isInteger(v) && v >= 0]).toEqual([context, true]);
    }
    expect(deriveTargets({ ...input })).toEqual(out);
  }
});

test('a typed goal below the floor fails the screens\' refusal check clampCalories(x) !== x', () => {
  const rand = seeded(1279);
  for (let i = 0; i < CASES; i++) {
    const sex = SEXES[i % SEXES.length];
    const floor = calorieFloor(sex);
    const below = Math.floor(rand() * floor);
    expect([sex, below, clampCalories(below, sex) !== below]).toEqual([sex, below, true]);
  }
});

test('a typed goal inside the band is kept as typed', () => {
  const rand = seeded(1280);
  for (let i = 0; i < CASES; i++) {
    const sex = SEXES[i % SEXES.length];
    const floor = calorieFloor(sex);
    const inside = floor + Math.floor(rand() * (CALORIE_TARGET_MAX - floor + 1));
    expect([sex, inside, clampCalories(inside, sex)]).toEqual([sex, inside, inside]);
  }
});

test('the store backstop clampCalories raises or lowers into the band as a whole number, the same every time', () => {
  const rand = seeded(1281);
  for (let i = 0; i < CASES; i++) {
    const sex = SEXES[i % SEXES.length];
    const n = (rand() - 0.25) * 4 * CALORIE_TARGET_MAX;
    const out = clampCalories(n, sex);
    expect([sex, n, Number.isInteger(out) && out >= calorieFloor(sex) && out <= CALORIE_TARGET_MAX]).toEqual([sex, n, true]);
    expect(clampCalories(n, sex)).toBe(out);
  }
});

/** Whole numbers from `from` to `to`, both ends included. */
const span = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i);

// Round 1564: the macros split from a target the user adjusted (onboarding targets screen).
// The screens keep that target a whole number between the floor and the maximum.
test('an adjusted target keeps its calories, and its macros are whole, finite and add back up to it', () => {
  const pick = pickFrom(1564);
  for (let i = 0; i < CASES; i++) {
    const sex = pick(SEXES);
    const input: DeriveInput = {
      age: pick(span(13, 100)),
      sex,
      height_cm: pick(span(120, 220)),
      weight_kg: pick(span(30, 250)),
      activity_level: pick(ACTIVITY),
      goal: pick(GOALS),
      calorie_target: pick(span(calorieFloor(sex), CALORIE_TARGET_MAX)),
    };
    const out = deriveTargets(input);
    const context = JSON.stringify(input);
    expect([context, out.calories]).toEqual([context, input.calorie_target]);
    for (const v of Object.values(out)) {
      expect([context, Number.isInteger(v) && v >= 0]).toEqual([context, true]);
    }
    expect([context, out.fibre >= 25]).toEqual([context, true]);
    // Rounding each macro to a whole gram moves the sum by at most 2 kcal; carbs at 0 were clamped.
    const kcal = out.protein * 4 + out.carbs * 4 + out.fat * 9;
    if (out.carbs > 0) expect([context, Math.abs(kcal - out.calories) <= 2]).toEqual([context, true]);
    expect(deriveTargets({ ...input })).toEqual(out);
  }
});

// Round 1565: a target adjusted to 1200 as female stayed 1200 after going back and changing
// sex to male, so the preview showed a target under the male floor. Any adjusted target under
// the floor for the sex, 0 included, now reads as the floor.
test('an adjusted target under the floor for the sex reads as the floor', () => {
  const pick = pickFrom(1565);
  const rand = seeded(1565);
  for (let i = 0; i < CASES; i++) {
    const sex = pick(SEXES);
    const below = pick(span(0, calorieFloor(sex) - 1));
    const out = deriveTargets({ ...drawInput(rand), sex, calorie_target: below });
    expect([sex, below, out.calories]).toEqual([sex, below, calorieFloor(sex)]);
  }
});
