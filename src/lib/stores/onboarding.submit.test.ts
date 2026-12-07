// Row 31, round 1566: the onboarding POST sends an adjusted calorie target no lower than the
// floor for the sex it is sent with, the floor the server checks it against
// (backend/internal/goals/goals.go) and the one the targets preview shows.
import { deriveTargets } from '@/lib/onboarding/deriveTargets';
import { onboardingPayload, useOnboardingStore } from '@/lib/stores/onboarding';
import type { Sex } from '@/lib/types';

beforeEach(() => useOnboardingStore.getState().reset());

test.each([
  ['male', 1200, 1500],
  ['female', 0, 1200],
] as [Sex, number, number][])('a %s user with a stored target of %i is sent %i', (sex, stored, sent) => {
  const s = useOnboardingStore.getState();
  s.setMeasurements({ age: 30, sex, height_cm: 175, weight_kg: 70 });
  s.setCalorieTarget(stored);
  expect(onboardingPayload(useOnboardingStore.getState()).calorie_target).toBe(sent);
});

// Round 1568: a target set as female stayed under the floor in the store after the sex changed.
test.each([
  ['male', 1500],
  ['other', 1500],
] as [Sex, number][])('a target of 1200 set as female reads %s\'s floor of %i in the store, preview and payload', (sex, floor) => {
  const s = useOnboardingStore.getState();
  s.setMeasurements({ age: 30, sex: 'female', height_cm: 175, weight_kg: 70 });
  s.setCalorieTarget(1200);
  s.setMeasurements({ sex });
  const state = useOnboardingStore.getState();
  const preview = deriveTargets({
    age: 30,
    sex,
    height_cm: 175,
    weight_kg: 70,
    activity_level: 'sedentary',
    goal: 'track',
    calorie_target: state.calorie_target,
  })!;
  expect([state.calorie_target, preview.calories, onboardingPayload(state).calorie_target]).toEqual([floor, floor, floor]);
});
