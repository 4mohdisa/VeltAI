// What the AI screens need of an answer, as gymShapes.ts does for the gym and energy ones.
import { isNumber, isObject, isText, listOf, orNull, withFields } from './gymShapes';

export const isMorningBrief = orNull(withFields({ id: isText, brief: isText }));

export const isInsights = listOf(
  withFields({ id: isText, type: orNull(isText), title: isText, body: isText, created_at: isText }),
);

export const isAnomalies = listOf(
  withFields({
    id: isText,
    title: (v) => v == null || isText(v),
    body: (v) => v == null || isText(v),
    created_at: isText,
  }),
);

const isLearnedProfile = withFields({
  typical_daily_calories: isNumber,
  goal_adherence_score: isNumber,
  gym_patterns: isObject,
  scan_accuracy_profile: orNull(isObject),
  last_rebuilt: isText,
});

export const isProfile = (v: unknown) => isObject(v) && (v.not_enough_data === true || isLearnedProfile(v));

export const isAnswer = (v: unknown) => isObject(v) && (v.state === 'not_enough_data' || isText(v.answer));
