// Onboarding store + payload assembly. onboardingPayload is pure; the store is
// zustand-backed and persists via the secure-store adapter (mocked in jest).
import * as SecureStore from 'expo-secure-store';

import { resetAllStores } from '@/lib/auth/resetRegistry';
import { claimOnboardingAnswers, useOnboardingStore, onboardingPayload } from '@/lib/stores/onboarding';
import { secureStorage } from '@/lib/stores/secureStorage';
import type { OnboardingSession } from '@/lib/types';

const base: OnboardingSession = {
  goal: 'lose',
  activity_level: 'moderate',
  cuisines: ['western'],
  dietary_requirements: ['halal'],
  age: 30,
  sex: 'male',
  height_cm: 180,
  weight_kg: 80,
  target_weight_kg: 75,
  calorie_target: null,
  body_type: null,
};

describe('onboardingPayload', () => {
  test('includes every set field with canonical units', () => {
    expect(onboardingPayload(base)).toMatchObject({
      age: 30,
      sex: 'male',
      height: 180,
      height_unit: 'cm',
      weight: 80,
      weight_unit: 'kg',
      activity_level: 'moderate',
      goal: 'lose',
      cuisines: ['western'],
      dietary_requirements: ['halal'],
    });
  });

  test('omits body_type when unset', () => {
    expect('body_type' in onboardingPayload(base)).toBe(false);
  });

  test('includes body_type when set', () => {
    expect(onboardingPayload({ ...base, body_type: 'skinny' }).body_type).toBe('skinny');
  });

  test('defaults unset optionals to safe values', () => {
    const sparse: OnboardingSession = {
      ...base,
      age: null,
      sex: null,
      height_cm: null,
      weight_kg: null,
      activity_level: null,
      goal: null,
    };
    expect(onboardingPayload(sparse)).toMatchObject({
      age: 0,
      sex: 'other',
      height: 0,
      weight: 0,
      activity_level: 'sedentary',
      goal: 'track',
    });
  });
});

describe('onboarding store', () => {
  beforeEach(() => useOnboardingStore.getState().reset());

  test('setters update state', () => {
    const s = useOnboardingStore.getState();
    s.setGoal('muscle');
    s.setBodyType('skinny');
    s.setActivity('light');
    s.setMeasurements({ age: 28, sex: 'female', height_cm: 165, weight_kg: 60 });
    const now = useOnboardingStore.getState();
    expect(now.goal).toBe('muscle');
    expect(now.body_type).toBe('skinny');
    expect(now.activity_level).toBe('light');
    expect(now.age).toBe(28);
  });

  test('reset() clears back to empty', () => {
    useOnboardingStore.getState().setGoal('lose');
    useOnboardingStore.getState().reset();
    expect(useOnboardingStore.getState().goal).toBeNull();
    expect(useOnboardingStore.getState().body_type).toBeNull();
  });

  test('payload reflects the live store', () => {
    const s = useOnboardingStore.getState();
    s.setMeasurements({ age: 40, sex: 'male', height_cm: 175, weight_kg: 70 });
    s.setActivity('light');
    s.setGoal('track');
    const p = onboardingPayload(useOnboardingStore.getState());
    expect(p.age).toBe(40);
    expect(p.activity_level).toBe('light');
    expect(p.goal).toBe('track');
  });

  test('secure-store adapter round-trips (persist + rehydrate)', async () => {
    await secureStorage.setItem('lume.test', JSON.stringify({ goal: 'muscle' }));
    const raw = await secureStorage.getItem('lume.test');
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw as string).goal).toBe('muscle');
  });
});

describe('whose answers they are', () => {
  const answers = () => {
    const { goal, age, account } = useOnboardingStore.getState();
    return { goal, age, account };
  };
  const answer = () => {
    useOnboardingStore.getState().setGoal('lose');
    useOnboardingStore.getState().setMeasurements({ age: 41 });
  };
  beforeEach(() => useOnboardingStore.getState().reset());

  test('given signed out, they bind to the account that signs in next', () => {
    answer();
    expect(answers()).toEqual({ goal: 'lose', age: 41, account: null });
    claimOnboardingAnswers('user_a');
    expect(answers()).toEqual({ goal: 'lose', age: 41, account: 'user_a' });
  });

  test('given signed in, they are that account\'s, and stay when it signs in again', () => {
    claimOnboardingAnswers('user_a');
    answer();
    claimOnboardingAnswers('user_a');
    expect(answers()).toEqual({ goal: 'lose', age: 41, account: 'user_a' });
  });

  test('another account clears all of them, with the place and the completed flag', () => {
    claimOnboardingAnswers('user_a');
    answer();
    useOnboardingStore.getState().setLastStep('/onboarding/paywall');
    useOnboardingStore.getState().markCompleted();
    claimOnboardingAnswers('user_b');
    expect(answers()).toEqual({ goal: null, age: null, account: 'user_b' });
    expect(useOnboardingStore.getState()).toMatchObject({ last_step: null, completed: false });
  });

  test('the account is stored with them, and a claim made before they are read back waits', async () => {
    const stored = { state: { goal: 'lose', age: 41, account: 'user_a' }, version: 0 };
    await secureStorage.setItem('lume.onboarding', JSON.stringify(stored));
    const reading = useOnboardingStore.persist.rehydrate();
    claimOnboardingAnswers('user_b');
    await reading;
    expect(answers()).toEqual({ goal: null, age: null, account: 'user_b' });
    const kept = JSON.parse((await secureStorage.getItem('lume.onboarding')) as string);
    expect(kept.state).toMatchObject({ goal: null, age: null, account: 'user_b' });
  });

  test('of claims made before they are read back, only the last counts', async () => {
    const stored = { state: { goal: 'lose', age: 41, account: 'user_b' }, version: 0 };
    await secureStorage.setItem('lume.onboarding', JSON.stringify(stored));
    const reading = useOnboardingStore.persist.rehydrate();
    claimOnboardingAnswers('user_a');
    claimOnboardingAnswers('user_b');
    await reading;
    expect(answers()).toEqual({ goal: 'lose', age: 41, account: 'user_b' });
  });
});

describe('answers the Keychain could not read', () => {
  const KEY = 'lume.onboarding';
  const SAVED = { goal: 'lose', age: 41, cuisines: ['western'], last_step: '/onboarding/goal', account: 'user_a' };
  const state = () => useOnboardingStore.getState();
  const stored = async () => JSON.parse((await SecureStore.getItemAsync(KEY)) as string).state;
  const settle = () => new Promise((r) => setImmediate(r));
  let read: jest.SpyInstance;

  /** Launch with a Keychain that refuses every read until read.mockRestore(). */
  async function launchUnread(saved: object = SAVED) {
    await SecureStore.setItemAsync(KEY, JSON.stringify({ state: saved, version: 0 }));
    useOnboardingStore.setState(useOnboardingStore.getInitialState(), true);
    await settle();
    await SecureStore.setItemAsync(KEY, JSON.stringify({ state: saved, version: 0 }));
    read = jest.spyOn(SecureStore, 'getItemAsync').mockRejectedValue(new Error('keychain'));
    await useOnboardingStore.persist.rehydrate();
    expect(useOnboardingStore.persist.hasHydrated()).toBe(true);
  }
  beforeEach(() => state().reset());
  afterEach(async () => {
    read.mockRestore();
    await useOnboardingStore.persist.rehydrate();
  });

  test('are not written over by a save', async () => {
    await launchUnread();
    state().setGoal('muscle');
    state().setLastStep('/onboarding');
    await settle();
    expect(state().goal).toBe('muscle');
    read.mockRestore();
    expect(await stored()).toEqual(SAVED);
  });

  test('come back with the first save once they can be read, under what was answered since', async () => {
    await launchUnread();
    state().setActivity('light');
    await settle();
    read.mockRestore();
    state().setGoal('muscle');
    state().setCalorieTarget(1900);
    await settle();
    const all = { ...SAVED, goal: 'muscle', activity_level: 'light', calorie_target: 1900 };
    expect(state()).toMatchObject(all);
    expect(await stored()).toMatchObject(all);
  });

  test('are read again by a relaunch', async () => {
    await launchUnread();
    state().setGoal('muscle');
    await settle();
    read.mockRestore();
    await useOnboardingStore.persist.rehydrate();
    expect(state()).toMatchObject(SAVED);
  });

  test('of another account do not come back', async () => {
    await launchUnread();
    claimOnboardingAnswers('user_b');
    read.mockRestore();
    state().setGoal('muscle');
    await settle();
    expect(state()).toMatchObject({ goal: 'muscle', age: null, last_step: null, account: 'user_b' });
    expect(await stored()).toMatchObject({ goal: 'muscle', age: null, account: 'user_b' });
  });

  test('given signed out come back for the account that signed in', async () => {
    await launchUnread({ ...SAVED, account: null });
    claimOnboardingAnswers('user_b');
    read.mockRestore();
    state().setGoal('muscle');
    await settle();
    expect(state()).toMatchObject({ ...SAVED, goal: 'muscle', account: 'user_b' });
  });

  test('are cleared by a sign-out, and do not come back', async () => {
    await launchUnread();
    await resetAllStores();
    read.mockRestore();
    await settle();
    state().setLastStep('/onboarding');
    await settle();
    expect(state()).toMatchObject({ goal: null, age: null, account: null });
    expect(await stored()).toMatchObject({ goal: null, age: null, account: null });
  });

  test('that turn out corrupt are replaced', async () => {
    await launchUnread();
    read.mockRestore();
    await SecureStore.setItemAsync(KEY, 'not json');
    state().setGoal('muscle');
    await settle();
    expect(await stored()).toMatchObject({ goal: 'muscle', age: null });
  });

  test('a corrupt value is ignored, not deleted, and the store finishes loading', async () => {
    await launchUnread();
    read.mockRestore();
    await SecureStore.setItemAsync(KEY, 'not json');
    useOnboardingStore.setState(useOnboardingStore.getInitialState(), true);
    await settle();
    await SecureStore.setItemAsync(KEY, 'not json');
    await useOnboardingStore.persist.rehydrate();
    expect(useOnboardingStore.persist.hasHydrated()).toBe(true);
    expect(state()).toEqual(useOnboardingStore.getInitialState());
    expect(await SecureStore.getItemAsync(KEY)).toBe('not json');
  });

  test('a missing value is no answers, and a save is written', async () => {
    await launchUnread();
    read.mockRestore();
    await SecureStore.deleteItemAsync(KEY);
    useOnboardingStore.setState(useOnboardingStore.getInitialState(), true);
    await settle();
    await SecureStore.deleteItemAsync(KEY);
    await useOnboardingStore.persist.rehydrate();
    expect(state()).toEqual(useOnboardingStore.getInitialState());
    state().setGoal('muscle');
    await settle();
    expect(await stored()).toMatchObject({ goal: 'muscle' });
  });
});
