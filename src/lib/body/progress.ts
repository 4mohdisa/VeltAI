// Row 39 · The numbers behind a body progress figure: where the weigh-ins start and
// stand, and the body fat and muscle values a figure is drawn from. An illustration's
// inputs, never a measurement of body composition. Pure; nothing here draws.
import type { BodyWeightPoint } from '@/lib/data/bodyWeightPoints';
import type { BodyType, Sex } from '@/lib/types';

/** The first and the latest weight of the trend, in the points' own unit, or null
 *  with no points. The points come from bodyWeightPoints, which keeps one per device
 *  day, the latest entry of the day, a logged weight over a Health sample. */
export function weightEnds(points: BodyWeightPoint[]): { start: number; latest: number } | null {
  if (points.length === 0) return null;
  return { start: points[0].weight, latest: points[points.length - 1].weight };
}

export type BodyProgressInput = {
  startWeightKg: number | null;
  /** Null before any weigh-in: the latest figure is then the start figure. */
  latestWeightKg: number | null;
  targetWeightKg: number | null;
  sex: Sex | null;
  heightCm: number | null;
  age: number | null;
  bodyType: BodyType | null;
  /** Recent training as a share of a full training load, 0 (none) to 1. */
  trainingVolume: number;
};

/** Both from 0 (least) to 1 (most). */
export type BodyShape = { bodyFat: number; muscle: number };

export type BodyProgress = { start: BodyShape; latest: BodyShape; target: BodyShape | null };

/** The body fat percentages drawn as 0 and as 1. */
const BODY_FAT_PERCENT_MIN = 5;
const BODY_FAT_PERCENT_MAX = 45;
/** Percentage points a body type moves the estimate: BMI alone reads a muscular
 *  build as fat and a skinny fat one as lean. */
const BODY_TYPE_FAT_POINTS: Record<BodyType, number> = { skinny: -3, skinny_fat: 4, average: 0, overweight: 3, muscular: -6 };
/** Muscle for a body type before any training is counted. */
const BODY_TYPE_MUSCLE: Record<BodyType, number> = { skinny: 0.2, skinny_fat: 0.2, average: 0.4, overweight: 0.4, muscular: 0.8 };
/** How far a full training load lifts muscle above the body type's own. */
const TRAINING_MUSCLE_LIFT = 0.2;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Start, latest and target figures for a body, or null when the start weight,
 *  height or age is not known. Body fat is the Deurenberg estimate (1.2 x BMI +
 *  0.23 x age - 10.8 for male - 5.4, with 'other' or no sex halfway between),
 *  moved by the body type and scaled so 5 percent is 0 and 45 percent is 1. Muscle
 *  is the body type's own, lifted by recent training for the latest and target
 *  figures; the start figure counts none, so with no weigh-in and no training the
 *  latest figure is the start figure. Every value is clamped 0 to 1. */
export function bodyProgressInputs(input: BodyProgressInput): BodyProgress | null {
  const { startWeightKg, heightCm, age, bodyType } = input;
  if (!isPositive(startWeightKg) || !isPositive(heightCm) || !isPositive(age)) return null;

  const male = input.sex === 'male' ? 1 : input.sex === 'female' ? 0 : 0.5;
  const fatPoints = bodyType ? BODY_TYPE_FAT_POINTS[bodyType] : 0;
  const bodyFat = (weightKg: number) => {
    const bmi = weightKg / (heightCm / 100) ** 2;
    const percent = 1.2 * bmi + 0.23 * age - 10.8 * male - 5.4 + fatPoints;
    return clamp01((percent - BODY_FAT_PERCENT_MIN) / (BODY_FAT_PERCENT_MAX - BODY_FAT_PERCENT_MIN));
  };
  const untrained = bodyType ? BODY_TYPE_MUSCLE[bodyType] : BODY_TYPE_MUSCLE.average;
  const trained = clamp01(untrained + TRAINING_MUSCLE_LIFT * clamp01(input.trainingVolume || 0));

  return {
    start: { bodyFat: bodyFat(startWeightKg), muscle: untrained },
    latest: { bodyFat: bodyFat(isPositive(input.latestWeightKg) ? input.latestWeightKg : startWeightKg), muscle: trained },
    target: isPositive(input.targetWeightKg) ? { bodyFat: bodyFat(input.targetWeightKg), muscle: trained } : null,
  };
}

const isPositive = (n: number | null): n is number => n != null && Number.isFinite(n) && n > 0;
