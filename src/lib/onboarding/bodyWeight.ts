// Typed body weight: how the text reads as a number and which weights are accepted.
// Shared by onboarding Measurements and the Goals screen's Log weight entry. Pure,
// so the rules can be tested without rendering.
import { LB_TO_KG, type WeightUnit } from '@/lib/units';

/** The accepted body weight band in kg, in whichever unit it was typed. */
export const BODY_WEIGHT_KG_MIN = 30;
export const BODY_WEIGHT_KG_MAX = 300;
/** The same band as shown to someone typing pounds. */
export const BODY_WEIGHT_LB_MIN = 66;
export const BODY_WEIGHT_LB_MAX = 661;

export const round1 = (n: number) => Math.round(n * 10) / 10;

// A typed weight or height in cm as a positive number, or null: ASCII digits with
// at most one decimal point or comma (a comma-decimal keyboard types 2,5) and
// nothing else. parseFloat stopped at the first letter and read "70abc" as 70.
export const parseDecimal = (text: string): number | null => {
  const n = /^\d+[.,]?\d*$/.test(text.trim()) ? Number(text.trim().replace(',', '.')) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
};

/** Typed weight text as kg to one decimal, or null when it is not a number. */
export const weightTextToKg = (text: string, unit: WeightUnit): number | null => {
  const n = parseDecimal(text);
  if (n == null) return null;
  return unit === 'kg' ? round1(n) : round1(n * LB_TO_KG);
};

export const isBodyWeightKg = (kg: number | null): kg is number =>
  kg != null && kg >= BODY_WEIGHT_KG_MIN && kg <= BODY_WEIGHT_KG_MAX;

/** A weight to log, in the unit it was typed and to one decimal, or null when the
 *  text is not a number or falls outside the band. */
export const bodyWeightEntry = (text: string, unit: WeightUnit): number | null => {
  const n = parseDecimal(text);
  return n != null && isBodyWeightKg(weightTextToKg(text, unit)) ? round1(n) : null;
};
