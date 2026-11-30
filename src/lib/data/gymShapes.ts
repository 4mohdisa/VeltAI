// What the gym and energy screens need of an answer. Its declared type is only a promise: a 2xx
// body of another shape (an array, a plain {}, a missing field) would crash them, or pass
// for an empty result. Other fields are display only and may be absent.
import type { GymPatterns } from '@/lib/api';

type Check = (v: unknown) => boolean;
type Fields = Record<string, unknown>;

export const isText: Check = (v) => typeof v === 'string';
export const isNumber: Check = (v) => typeof v === 'number';
const isFlag: Check = (v) => typeof v === 'boolean';
export const isObject = (v: unknown): v is Fields => typeof v === 'object' && v !== null && !Array.isArray(v);
export const orNull =
  (check: Check): Check =>
  (v) => v === null || check(v);
export const listOf =
  (check: Check): Check =>
  (v) => Array.isArray(v) && v.every(check);
export const withFields =
  (checks: Record<string, Check>): Check =>
  (v) => isObject(v) && Object.entries(checks).every(([field, check]) => check(v[field]));

const isNamed = withFields({ id: isText, name: isText });
const isTemplate = withFields({ id: isText, name: isText, exercises: listOf(isObject) });

export const isGymSessions = listOf(
  withFields({
    id: isText,
    date: isText,
    duration_minutes: (v) => v == null || isNumber(v),
    exercises: (v) => v == null || listOf(withFields({ name: isText }))(v),
  }),
);

export const isToday = orNull(
  withFields({ is_rest_day: isFlag, template: orNull(isNamed), exercises: listOf(isObject) }),
);

export const isSchedule = listOf(
  withFields({ day_of_week: isNumber, is_rest_day: isFlag, template: orNull(isTemplate) }),
);

export const isTemplates = listOf(isTemplate);

export const isExercises = listOf(isNamed);

export const isProgress = orNull(
  withFields({ history: listOf(withFields({ date: isText })), personal_best: orNull(isObject), trend: isText }),
);

export const isGymPatternsShape = withFields({
  most_trained_muscles: listOf(isText),
  least_trained_muscles: listOf(isText),
  avg_sessions_per_week: isNumber,
  adherence_rate: isNumber,
  customization_rate: isNumber,
  most_missed_day: orNull(isText),
  muscle_volume_map: orNull(isObject),
  last_rebuilt: orNull(isText),
}) as (p: unknown) => p is GymPatterns;

export const isPatterns = orNull(isGymPatternsShape);

export const isEnergyDay = withFields({
  date: isText,
  calories_in: isNumber,
  calories_out_bmr: orNull(isNumber),
  calories_out_exercise: isNumber,
  calories_out_total: orNull(isNumber),
  net_balance: orNull(isNumber),
  target: orNull(isNumber),
});

export const isEnergyWeek = withFields({ days: listOf(isEnergyDay) });
