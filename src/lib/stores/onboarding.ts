// Onboarding progress store — survives app restarts so a user who quits mid-flow
// resumes where they left off. Persisted via expo-secure-store (see
// ./secureStorage). The answers are cleared on sign-out (see
// src/lib/auth/resetRegistry.ts), not on markCompleted. An expired session keeps them
// for the account they belong to (claimOnboardingAnswers).
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

import i18n from '@/lib/i18n';
import { withCalorieFloor } from '@/lib/onboarding/deriveTargets';
import { withinLaunchLimit } from '@/lib/storage/launchRead';
import { secureStorage } from './secureStorage';
import type {
  ActivityLevel,
  BodyType,
  CuisineType,
  DietaryRequirement,
  Goal,
  OnboardingSession,
  Sex,
  TrainingDays,
} from '@/lib/types';

type Measurements = {
  age?: number | null;
  sex?: Sex | null;
  height_cm?: number | null;
  weight_kg?: number | null;
  target_weight_kg?: number | null;
  /**
   * The user's chosen INPUT units and the raw feet/inches they typed.
   *
   * Only `height_cm` / `weight_kg` are canonical and only those are ever sent.
   * These exist so the form redraws exactly as the user left it: without them
   * the ft/in boxes were recomputed from cm on every remount, so 5 ft 11 in
   * could come back as 5 ft 11 in — or, on a value that does not divide
   * evenly, visibly different digits (audit 2026-08-08). Nothing is lost
   * either way; this is about not changing numbers under the user.
   */
  height_unit?: 'cm' | 'ftin' | null;
  weight_unit?: 'kg' | 'lb' | null;
  height_ft_text?: string | null;
  height_in_text?: string | null;
};

type OnboardingState = OnboardingSession & {
  completed: boolean;
  /** The Clerk user the answers belong to; null until one signs in. */
  account: string | null;
  /** Not sent in POST /api/onboarding; the backend has no field for it yet. */
  training_days: TrainingDays;
  height_unit: 'cm' | 'ftin' | null;
  weight_unit: 'kg' | 'lb' | null;
  height_ft_text: string | null;
  height_in_text: string | null;
  /**
   * The onboarding route the user last had on screen, persisted with the
   * answers. Without it a reload dropped everyone back at Welcome no matter
   * how far they had got: the answers survived, the POSITION did not, so the
   * flow *looked* like it had lost everything (audit 2026-08-08).
   */
  last_step: string | null;
  setLastStep: (route: string) => void;
  setGoal: (goal: Goal) => void;
  setActivity: (level: ActivityLevel) => void;
  setTrainingDays: (days: TrainingDays) => void;
  setCuisines: (cuisines: CuisineType[]) => void;
  setDietaryReqs: (reqs: DietaryRequirement[]) => void;
  setMeasurements: (m: Measurements) => void;
  setCalorieTarget: (calories: number | null) => void;
  setBodyType: (bodyType: BodyType) => void;
  markCompleted: () => void;
  reset: () => void;
};

const EMPTY: Omit<OnboardingState, 'setLastStep' | 'setGoal' | 'setActivity' | 'setTrainingDays' | 'setCuisines' | 'setDietaryReqs' | 'setMeasurements' | 'setCalorieTarget' | 'setBodyType' | 'markCompleted' | 'reset'> = {
  goal: null,
  activity_level: null,
  training_days: 'days_3_4',
  cuisines: [],
  dietary_requirements: [],
  age: null,
  sex: null,
  height_cm: null,
  weight_kg: null,
  target_weight_kg: null,
  calorie_target: null,
  body_type: null,
  completed: false,
  account: null,
  last_step: null,
  height_unit: null,
  weight_unit: null,
  height_ft_text: null,
  height_in_text: null,
};

const NUMBERS: ReadonlySet<string> = new Set(['age', 'height_cm', 'weight_kg', 'target_weight_kg', 'calorie_target']);

/** An answer missing from an older build's record is fine; one of the wrong type is not. */
function areSavedAnswers(state: unknown): boolean {
  if (typeof state !== 'object' || state === null || Array.isArray(state)) return false;
  const saved = state as Record<string, unknown>;
  return Object.entries(EMPTY).every(([key, initial]) => {
    const value = saved[key];
    if (value === undefined || value === initial) return true;
    if (Array.isArray(initial)) return Array.isArray(value) && value.every((v) => typeof v === 'string');
    if (initial !== null) return typeof value === typeof initial;
    return typeof value === (NUMBERS.has(key) ? 'number' : 'string');
  });
}

/** The saved answers; corrupt ones read as none, and the next answer saved replaces them.
 *  Rejects when the Keychain could not be read. */
async function savedAnswers(name: string): Promise<{ raw: string; state: Partial<OnboardingState> } | null> {
  const raw = await secureStorage.getItem(name);
  try {
    const state: unknown = JSON.parse(raw ?? 'null')?.state;
    return raw !== null && areSavedAnswers(state) ? { raw, state: state as Partial<OnboardingState> } : null;
  } catch {
    return null;
  }
}

// The last read failed or was too slow for the launch, so what is saved is not known and must not be written over.
let unread = false;

/** Finishes loading even so: the launch gate waits on it. */
async function readAnswers(name: string): Promise<string | null> {
  try {
    const saved = await withinLaunchLimit(savedAnswers(name));
    unread = false;
    return saved?.raw ?? null;
  } catch {
    unread = true;
    return null;
  }
}

/** Saved answers not read yet are read again first, and come back under those given since. */
async function writeAnswers(name: string, value: string): Promise<void> {
  if (!unread) {
    await secureStorage.setItem(name, value);
    return;
  }
  const saved = await savedAnswers(name).catch(() => undefined);
  if (saved === undefined || !unread) return; // still unread, or a save meanwhile wrote them
  unread = false;
  const current = useOnboardingStore.getState();
  const given = Object.entries(EMPTY).flatMap(([key, initial]) => {
    const answer = current[key as keyof typeof EMPTY];
    return answer === initial ? [] : [[key, answer]];
  });
  const isOther = current.account !== null && (saved?.state.account ?? current.account) !== current.account;
  useOnboardingStore.setState({ ...(isOther ? {} : saved?.state), ...Object.fromEntries(given) });
}

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      ...EMPTY,
      setLastStep: (last_step) => set({ last_step }),
      setGoal: (goal) => set({ goal }),
      setActivity: (activity_level) => set({ activity_level }),
      setTrainingDays: (training_days) => set({ training_days }),
      setCuisines: (cuisines) => set({ cuisines }),
      setDietaryReqs: (dietary_requirements) => set({ dietary_requirements }),
      setMeasurements: (m) =>
        set((s) => ({
          ...s,
          ...m,
          ...(m.sex && s.calorie_target != null ? { calorie_target: withCalorieFloor(m.sex, s.calorie_target) } : {}),
        })),
      setCalorieTarget: (calorie_target) => set({ calorie_target }),
      setBodyType: (body_type) => set({ body_type }),
      markCompleted: () => set({ completed: true }),
      reset: () => {
        unread = false; // cleared on purpose, read or not
        set({ ...EMPTY });
      },
    }),
    {
      name: 'lume.onboarding',
      storage: createJSONStorage(() => ({ ...secureStorage, getItem: readAnswers, setItem: writeAnswers })),
    },
  ),
);

let claimant: string | null = null;

function applyClaim(): void {
  if (claimant === null) return;
  const { account } = useOnboardingStore.getState();
  const isOther = account !== null && account !== claimant;
  useOnboardingStore.setState({ ...(isOther ? EMPTY : {}), account: claimant });
  claimant = null;
}
// A claim made before the stored answers are read back waits for them.
useOnboardingStore.persist.onFinishHydration(applyClaim);

/** `userId` is signed in: answers given signed out become theirs, and those of another
 *  account are cleared. */
export function claimOnboardingAnswers(userId: string): void {
  claimant = userId;
  if (useOnboardingStore.persist.hasHydrated()) applyClaim();
}

/**
 * Client-side mirror of what POST /api/onboarding will accept, checked BEFORE
 * the request so a rejection is never the user's first sign of trouble.
 *
 * Every rule here exists on the server (backend/internal/goals/goals.go
 * postOnboarding): required age/sex/height/weight/activity/goal, age 13..120,
 * positive measurements, body_type from a known set. Keep the two in step —
 * this project has already shipped a validator that would have 400'd its own
 * client, and a hermetic suite could not see it.
 *
 * Returns null when the payload is good, or the reason it is not.
 */
export function validateOnboardingPayload(s: OnboardingSession): string | null {
  if (s.age == null) return i18n.t('onboarding.validation.ageMissing');
  if (s.age < 13 || s.age > 120) return i18n.t('onboarding.validation.ageRange');
  // The server requires a sex; the payload used to substitute 'other' for an
  // unanswered question, quietly deciding something the user never did — and
  // sex moves the BMR by 166 kcal and sets the safety floor.
  if (s.sex == null) return i18n.t('onboarding.validation.sexMissing');
  // Height and weight are REQUIRED and bounded — no median substitution
  // anywhere in the derivation path (decided 2026-08-08). Bounds mirror the
  // server (backend/internal/goals/goals.go) exactly.
  if (s.height_cm == null || s.height_cm <= 0) return i18n.t('onboarding.validation.heightMissing');
  if (s.height_cm < 100 || s.height_cm > 250) return i18n.t('onboarding.validation.heightRange');
  if (s.weight_kg == null || s.weight_kg <= 0) return i18n.t('onboarding.validation.weightMissing');
  if (s.weight_kg < 30 || s.weight_kg > 300) return i18n.t('onboarding.validation.weightRange');
  if (s.activity_level == null) return i18n.t('onboarding.validation.activityMissing');
  if (s.goal == null) return i18n.t('onboarding.validation.goalMissing');
  if (s.target_weight_kg != null && (s.target_weight_kg <= 0 || s.target_weight_kg > 1000)) {
    return i18n.t('onboarding.validation.targetWeight');
  }
  return null;
}

/** Assemble the collected answers into the POST /api/onboarding payload. */
export function onboardingPayload(s: OnboardingSession): {
  age: number;
  sex: string;
  height: number;
  height_unit: string;
  weight: number;
  weight_unit: string;
  activity_level: string;
  goal: string;
  cuisines: string[];
  dietary_requirements: string[];
  body_type?: string;
  target_weight?: number;
  calorie_target?: number;
} {
  return {
    age: s.age ?? 0,
    sex: s.sex ?? 'other',
    height: s.height_cm ?? 0,
    height_unit: 'cm', // stored canonical; the UI toggles display units only
    weight: s.weight_kg ?? 0,
    weight_unit: 'kg',
    activity_level: s.activity_level ?? 'sedentary',
    goal: s.goal ?? 'track',
    cuisines: s.cuisines,
    dietary_requirements: s.dietary_requirements,
    // Optional — omitted when not selected (backend treats it as optional).
    ...(s.body_type ? { body_type: s.body_type } : {}),
    // Both of these were collected by real screens and then dropped on the
    // floor: they were never in this payload, so the target-weight field was
    // decoration and "Adjust manually" changed a number that nothing read.
    ...(s.target_weight_kg ? { target_weight: s.target_weight_kg } : {}),
    ...(s.calorie_target != null ? { calorie_target: withCalorieFloor(s.sex ?? 'other', s.calorie_target) } : {}),
  };
}
