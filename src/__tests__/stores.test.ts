// Zustand store actions, driven via getState() — no rendering. Each suite
// resets its store in beforeEach so tests are order-independent.
import { todayISO } from '@/lib/data/mappers';
import { useFoodStore, type StoredFoodItem } from '@/lib/data/foodStore';
import { useGymStore } from '@/lib/data/gymStore';
import { useUserStore } from '@/lib/data/userStore';
import { aiGoals, hydrateFeedbackSettings, useSettingsStore } from '@/lib/settings/store';
import { FEATURE_KEYS, type FeatureKey } from '@/lib/feedback/features';
import { canPromptFeature, INITIAL_FEEDBACK_PROMPT_STATE } from '@/lib/feedback/throttle';
import { pickFrom, type Pick } from './helpers/seededPick';
import * as secureStoreMock from './mocks/expoSecureStore';
import { deriveGoals } from '@/lib/goals/derive';
import { mockGymSessions, mockMeals, mockSavedFoods, mockStreak, mockUser } from '@/lib/mock/data';
import { displayToKcal, IMPERIAL_PREFERENCES, kcalToDisplay, METRIC_PREFERENCES } from '@/lib/units';

const item = (over: Partial<StoredFoodItem> = {}) => ({
  name: 'Test food',
  quantityG: 100,
  calories: 200,
  protein: 10,
  carbs: 20,
  fat: 5,
  ...over,
});

const mealTotals = (m: { items: StoredFoodItem[] }) =>
  m.items.reduce(
    (a, it) =>
      it.status === 'ready' || it.status === 'failed'
        ? a
        : { calories: a.calories + it.calories, protein: a.protein + it.protein, carbs: a.carbs + it.carbs, fat: a.fat + it.fat },
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );

const food = () => useFoodStore.getState();
const findItem = (id: string) => {
  for (const m of food().meals) {
    const it = m.items.find((i) => i.id === id);
    if (it) return { meal: m, it };
  }
  return undefined;
};

describe('foodStore', () => {
  beforeEach(() => food().reset());

  test('seed recomputes meal totals from items', () => {
    for (const m of food().meals) {
      expect({ calories: m.calories, protein: m.protein, carbs: m.carbs, fat: m.fat }).toEqual(mealTotals(m));
    }
  });

  test('logMeal appends to an existing slot and recomputes totals', () => {
    const before = food().meals.find((m) => m.slot === 'Breakfast')!;
    const id = food().logMeal('Breakfast', item(), 'manual');
    const after = food().meals.find((m) => m.slot === 'Breakfast')!;
    expect(after.items).toHaveLength(before.items.length + 1);
    expect(after.items.at(-1)!.id).toBe(id);
    expect(after.calories).toBe(before.calories + 200);
    expect(after.protein).toBe(before.protein + 10);
  });

  test('logMeal creates the meal when the slot has none (Dinner not seeded)', () => {
    expect(food().meals.some((m) => m.slot === 'Dinner')).toBe(false);
    const id = food().logMeal('Dinner', item({ calories: 640, protein: 42, carbs: 55, fat: 22 }), 'voice');
    const dinner = food().meals.find((m) => m.slot === 'Dinner')!;
    expect(dinner.method).toBe('voice');
    expect(dinner.items.map((i) => i.id)).toEqual([id]);
    expect({ calories: dinner.calories, protein: dinner.protein, carbs: dinner.carbs, fat: dinner.fat }).toEqual({
      calories: 640,
      protein: 42,
      carbs: 55,
      fat: 22,
    });
  });

  test.each([
    ['pending true', true],
    ['pending false', false],
  ])('logMeal stores the pending flag (%s)', (_label, pending) => {
    const id = food().logMeal('Dinner', item(), 'photo', pending);
    expect(findItem(id)!.it.pending).toBe(pending);
  });

  test('deleteFoodItem removes the row and recomputes totals', () => {
    const breakfast = food().meals.find((m) => m.slot === 'Breakfast')!;
    const victim = breakfast.items[0];
    food().deleteFoodItem(victim.id);
    const after = food().meals.find((m) => m.slot === 'Breakfast')!;
    expect(after.items.some((i) => i.id === victim.id)).toBe(false);
    expect(after.calories).toBe(breakfast.calories - victim.calories);
  });

  test('deleteFoodItem drops the meal when its last item is removed', () => {
    const id = food().logMeal('Dinner', item(), 'manual');
    food().deleteFoodItem(id);
    expect(food().meals.some((m) => m.slot === 'Dinner')).toBe(false);
  });

  test('editFoodItem patches fields and recomputes totals', () => {
    const id = food().logMeal('Dinner', item(), 'manual');
    food().editFoodItem(id, { calories: 999, name: 'Edited' });
    const { meal, it } = findItem(id)!;
    expect(it.name).toBe('Edited');
    expect(meal.calories).toBe(999);
  });

  test('resolvePending swaps in the real item and clears pending', () => {
    const id = food().logMeal('Dinner', item({ name: 'Analyzing…', calories: 0, protein: 0, carbs: 0, fat: 0 }), 'photo', true);
    food().resolvePending(id, item({ name: 'Grilled chicken', calories: 330, protein: 45, carbs: 0, fat: 12 }));
    const { meal, it } = findItem(id)!;
    expect(it.pending).toBe(false);
    expect(it.name).toBe('Grilled chicken');
    expect(meal.calories).toBe(330);
  });

  test.each([
    ['ready excluded from totals', 'ready' as const, 0],
    ['failed excluded from totals', 'failed' as const, 0],
    ['confirmed counted in totals', 'confirmed' as const, 500],
    ['analyzing counted in totals', 'analyzing' as const, 500],
  ])('setItemStatus: %s', (_label, status, expectedCalories) => {
    const id = food().logMeal('Dinner', item({ calories: 500 }), 'photo');
    food().setItemStatus(id, status);
    const { meal, it } = findItem(id)!;
    expect(it.status).toBe(status);
    expect(meal.calories).toBe(expectedCalories);
  });

  test('updateScannedItem patches scan fields and recomputes on status flip', () => {
    const id = food().logMeal('Dinner', item({ calories: 500 }), 'photo');
    food().setItemStatus(id, 'ready');
    expect(findItem(id)!.meal.calories).toBe(0);
    food().updateScannedItem(id, {
      status: 'confirmed',
      quantityG: 150,
      calories: 750,
      confidence: 0.9,
      scanSessionId: 'scan_1',
      estimatedWeightG: 140,
    });
    const { meal, it } = findItem(id)!;
    expect(it.quantityG).toBe(150);
    expect(it.confidence).toBe(0.9);
    expect(it.scanSessionId).toBe('scan_1');
    expect(it.estimatedWeightG).toBe(140);
    expect(meal.calories).toBe(750);
  });

  test('saveFood prepends and returns the new id', () => {
    const id = food().saveFood({ name: 'Halloumi wrap', servingG: 220, calories: 480, protein: 24, carbs: 40, fat: 24 });
    expect(food().savedFoods[0]).toMatchObject({ id, name: 'Halloumi wrap' });
    expect(food().savedFoods).toHaveLength(mockSavedFoods.length + 1);
  });

  test('editSavedFood patches only the target', () => {
    food().editSavedFood('s1', { name: 'Oats v2', calories: 300 });
    const edited = food().savedFoods.find((f) => f.id === 's1')!;
    expect(edited).toMatchObject({ name: 'Oats v2', calories: 300, protein: mockSavedFoods[0].protein });
    expect(food().savedFoods.find((f) => f.id === 's2')!.name).toBe(mockSavedFoods[1].name);
  });

  test('unsaveFood removes the row', () => {
    food().unsaveFood('s1');
    expect(food().savedFoods.some((f) => f.id === 's1')).toBe(false);
    expect(food().savedFoods).toHaveLength(mockSavedFoods.length - 1);
  });

  test('reset restores the seed', () => {
    food().logMeal('Dinner', item(), 'manual');
    food().unsaveFood('s1');
    food().reset();
    expect(food().meals.map((m) => m.slot)).toEqual(mockMeals.map((m) => m.slot));
    expect(food().savedFoods).toEqual(mockSavedFoods);
  });
});

describe('gymStore', () => {
  const gym = () => useGymStore.getState();
  // V7: days are recorded by ISO date, not by a slot in a 30-cell grid.
  const today = () => todayISO();
  beforeEach(() => gym().reset());

  test('logGymSession records today by date, extends streak, prepends session', () => {
    gym().logGymSession({ durationMin: 45, effort: 9 });
    const s = gym();
    expect(s.streak.gymLoggedToday).toBe(true);
    expect(s.streak.current).toBe(mockStreak.current + 1);
    expect(s.streak.totalGymDays).toBe(mockStreak.totalGymDays + 1);
    expect(s.streak.longest).toBe(Math.max(mockStreak.longest, mockStreak.current + 1));
    expect(s.loggedDays).toEqual([{ date: today(), minutes: 45 }]);
    expect(s.sessions[0]).toMatchObject({ date: 'Today', durationMin: 45, effort: 9 });
    // The seed's row labelled 'Today' has no day, so it does not count as today's.
    expect(s.sessions.filter((x) => x.day === today())).toHaveLength(1);
  });

  describe('a row belongs to its day, not its label', () => {
    beforeEach(() => jest.useFakeTimers({ now: new Date(2026, 10, 30, 9, 0) }));
    afterEach(() => jest.useRealTimers());
    const row = (id: string, day: string) => ({ id, date: 'Today', day, durationMin: 40, effort: null });
    const idsAfterLogging = (id: string, day: string) => {
      useGymStore.setState({ sessions: [row(id, day)] });
      gym().logGymSession({ durationMin: 45 });
      return gym().sessions.map((x) => x.id);
    };

    // A Strava import does not count the day, so today can hold a server row before the first log.
    test("today's row from the server is kept beside the new log", () => {
      const imported = { ...row('strava-import', '2026-11-30'), strava: true };
      useGymStore.setState({ sessions: [imported] });
      gym().logGymSession({ durationMin: 45 });
      const { sessions } = gym();
      expect(sessions).toHaveLength(2);
      expect(sessions[0]).toMatchObject({ day: '2026-11-30', durationMin: 45 });
      expect(sessions[1]).toEqual(imported);
    });

    test("a row labelled 'Today' but dated yesterday is kept", () => {
      const ids = idsAfterLogging('yesterdays', '2026-11-29');
      expect(ids).toHaveLength(2);
      expect(ids[1]).toBe('yesterdays');
    });
  });

  test('a quick log with no duration records null minutes, never an invented length', () => {
    gym().logGymSession();
    expect(gym().loggedDays).toEqual([{ date: today(), minutes: null }]);
  });

  test('logGymSession is idempotent same-day', () => {
    gym().logGymSession();
    const after = gym();
    gym().logGymSession();
    expect(gym().streak).toEqual(after.streak);
    expect(gym().sessions).toEqual(after.sessions);
    expect(gym().loggedDays).toEqual(after.loggedDays);
  });

  test('logGymSession retains the energy level (Phase 14: was silently discarded)', () => {
    gym().logGymSession({ durationMin: 30, energy: 4 });
    expect(gym().sessions[0]).toMatchObject({ durationMin: 30, energy: 4 });
  });

  test('logGymSession updates longest when the streak passes it', () => {
    useGymStore.setState((s) => ({ streak: { ...s.streak, current: 21, longest: 21 } }));
    gym().logGymSession();
    expect(gym().streak.longest).toBe(22);
  });

  test('applyFreeze spends a token and freezes today', () => {
    gym().applyFreeze();
    expect(gym().streak.freezesAvailable).toBe(mockStreak.freezesAvailable - 1);
    expect(gym().frozenDates).toEqual([today()]);
  });

  test('applyFreeze is a no-op with zero tokens', () => {
    useGymStore.setState((s) => ({ streak: { ...s.streak, freezesAvailable: 0 } }));
    const before = gym();
    gym().applyFreeze();
    expect(gym().streak.freezesAvailable).toBe(0);
    expect(gym().frozenDates).toEqual(before.frozenDates);
  });

  test('reset restores the seed', () => {
    gym().logGymSession();
    gym().applyFreeze();
    gym().reset();
    expect(gym().streak).toEqual(mockStreak);
    expect(gym().sessions).toEqual(mockGymSessions);
    expect(gym().loggedDays).toEqual([]);
    expect(gym().frozenDates).toEqual([]);
  });
});

describe('userStore', () => {
  const user = () => useUserStore.getState();
  beforeEach(() => user().resetProfile());

  test('setProfile patches only the given fields', () => {
    user().setProfile({ name: 'Aisha', weightKg: 70 });
    expect(user().profile).toMatchObject({ name: 'Aisha', weightKg: 70, email: mockUser.email, heightCm: 178 });
  });

  test('resetProfile restores defaults', () => {
    user().setProfile({ name: 'Aisha', weightKg: 70, restrictions: ['halal'] });
    user().resetProfile();
    expect(user().profile).toMatchObject({ name: mockUser.name, weightKg: 82, restrictions: [] });
  });
});

describe('settings store', () => {
  const settings = () => useSettingsStore.getState();
  beforeEach(() => {
    useUserStore.getState().resetProfile();
    settings().reset();
  });

  test('seeds metric units and ai goal mode', () => {
    expect(settings().units).toEqual(METRIC_PREFERENCES);
    expect(settings().goalMode).toBe('ai');
    expect(settings().customGoals).toEqual(deriveGoals(useUserStore.getState().profile)!);
  });

  test.each([
    ['imperial', IMPERIAL_PREFERENCES],
    ['metric', METRIC_PREFERENCES],
  ] as const)('setSystem(%s) swaps the whole preference set', (system, expected) => {
    settings().setSystem(system);
    expect(settings().units).toEqual(expected);
  });

  test('setUnit patches a single dimension', () => {
    settings().setUnit('weight', 'lb');
    expect(settings().units).toEqual({ ...METRIC_PREFERENCES, weight: 'lb' });
  });

  test.each([['custom'], ['ai']] as const)('setGoalMode(%s)', (mode) => {
    settings().setGoalMode(mode);
    expect(settings().goalMode).toBe(mode);
  });

  test('setCustomGoals patches only given macros', () => {
    const before = settings().customGoals;
    settings().setCustomGoals({ calories: 1800, protein: 150 });
    expect(settings().customGoals).toEqual({ ...before, calories: 1800, protein: 150 });
  });

  test('resetGoalsToAi rederives from the current profile', () => {
    settings().setCustomGoals({ calories: 9999 });
    useUserStore.getState().setProfile({ weightKg: 60, goal: 'muscle' });
    settings().resetGoalsToAi();
    expect(settings().customGoals).toEqual(deriveGoals(useUserStore.getState().profile)!);
    expect(settings().customGoals.calories).not.toBe(9999);
  });

  // Round 214, the Goals save path: no route stores a zero target or one made from blank measurements.
  test('a kJ target is stored as fractional kcal and reads back as typed', () => {
    settings().setCustomGoals({ calories: displayToKcal(6277, 'kJ') });
    expect(kcalToDisplay(settings().customGoals.calories, 'kJ')).toBe(6277);
  });

  test.each([['male', 1500], ['female', 1200]] as const)('a %s target of 0 is stored as the floor, %s', (sex, floor) => {
    useUserStore.getState().setProfile({ sex });
    settings().setCustomGoals({ calories: 0 });
    expect(settings().customGoals.calories).toBe(floor);
  });

  test('blank measurements derive no target', () => {
    useUserStore.getState().setProfile({ weightKg: 0, heightCm: 0, age: 0 });
    expect(deriveGoals(useUserStore.getState().profile)).toBeNull();
  });

  test('reset to recommended with no server row and no measurements keeps the custom targets, never zeros', () => {
    settings().setGoalMode('custom');
    settings().setCustomGoals({ calories: 1800, protein: 120 });
    const mine = settings().customGoals;
    useUserStore.getState().setProfile({ weightKg: 0, heightCm: 0, age: 0 });
    settings().resetGoalsToAi();
    expect(settings().customGoals).toEqual(mine);
  });

  // useEffectiveGoals is a React hook (subscribes via selectors) so we assert its
  // branch logic on the same state it reads, via getState.
  const effective = () => {
    const s = settings();
    return s.goalMode === 'custom' ? s.customGoals : deriveGoals(useUserStore.getState().profile)!;
  };

  test('effective goals: ai mode follows the profile', () => {
    const before = effective();
    useUserStore.getState().setProfile({ weightKg: 95 });
    const after = effective();
    expect(after).toEqual(aiGoals());
    expect(after.calories).toBeGreaterThan(before.calories);
  });

  test('effective goals: custom mode returns customGoals and ignores profile changes', () => {
    settings().setGoalMode('custom');
    settings().setCustomGoals({ calories: 1750 });
    useUserStore.getState().setProfile({ weightKg: 95 });
    expect(effective()).toEqual(settings().customGoals);
    expect(effective().calories).toBe(1750);
  });

  test('reset restores seed and rederives ai goals', () => {
    settings().setSystem('imperial');
    settings().setLanguage('ar');
    settings().setGoalMode('custom');
    settings().setMacroSplitBy('percent');
    settings().reset();
    const s = settings();
    expect(s.units).toEqual(METRIC_PREFERENCES);
    expect(s.languageOverride).toBeNull();
    expect(s.goalMode).toBe('ai');
    expect(s.macroSplitBy).toBe('grams');
    expect(s.customGoals).toEqual(aiGoals());
  });

  test('custom calorie targets are clamped to the safety band (1.4.1)', () => {
    // The floor is sex-aware and read from the profile, whose default sex is
    // 'other'. REWRITTEN twice: 2026-08-06 the flat 1200 sat BELOW the
    // server's male floor (client accepted what the server 400'd); 2026-08-08
    // 'other' moved 1350 -> 1500, because declining to state a sex must not
    // buy a more permissive safety limit under 1.4.1 (see DECISIONS.md).
    settings().setCustomGoals({ calories: 0 });
    expect(settings().customGoals.calories).toBe(1500);
    settings().setCustomGoals({ calories: 50000 });
    expect(settings().customGoals.calories).toBe(10000);
    settings().setCustomGoals({ calories: 2200 });
    expect(settings().customGoals.calories).toBe(2200);
    // Non-calorie fields pass through untouched.
    settings().setCustomGoals({ protein: 5 });
    expect(settings().customGoals.protein).toBe(5);
  });

  // A raised target gets protein, carbs and fat split from it; one left alone keeps the user's grams.
  test.each([
    ['a target under the male floor is raised to it, with the macros split from it', 1300, 1500, true],
    ['a target above the male floor is unchanged, with the user\'s macros', 1800, 1800, false],
  ])('female to male: %s', (_, target, kept, raised) => {
    useUserStore.getState().setProfile({ sex: 'female', weightKg: 82, heightCm: 178, age: 28 });
    settings().setGoalMode('custom');
    settings().setCustomGoals({ calories: target, protein: 90, carbs: 100, fat: 40 });
    expect(settings().customGoals.calories).toBe(target);

    useUserStore.getState().setProfile({ sex: 'male' });

    const { calories, protein, carbs, fat } = settings().customGoals;
    expect(calories).toBe(kept);
    if (raised) expect(Math.abs(protein * 4 + carbs * 4 + fat * 9 - kept)).toBeLessThanOrEqual(10);
    else expect({ protein, carbs, fat }).toEqual({ protein: 90, carbs: 100, fat: 40 });
  });

  test('female to male: a target the user set is raised while the recommendation is showing too', () => {
    useUserStore.getState().setProfile({ sex: 'female', weightKg: 82, heightCm: 178, age: 28 });
    settings().setGoalMode('custom');
    settings().setCustomGoals({ calories: 1300 });
    settings().setGoalMode('ai');

    useUserStore.getState().setProfile({ sex: 'male' });

    expect(settings().customGoals.calories).toBe(1500);
  });
});

describe('Ask me for feedback', () => {
  beforeEach(() => {
    secureStoreMock.__reset();
    useSettingsStore.getState().reset();
  });

  /** The in-memory store re-seeds on launch, then the saved switch is read back. */
  const relaunch = async () => {
    useSettingsStore.setState({ askForFeedback: true });
    await hydrateFeedbackSettings();
    return useSettingsStore.getState().askForFeedback;
  };

  test('is on by default, and stays on with nothing saved', async () => {
    expect(useSettingsStore.getState().askForFeedback).toBe(true);
    await expect(relaunch()).resolves.toBe(true);
  });

  test('off survives a relaunch, and so does turning it back on', async () => {
    useSettingsStore.getState().setAskForFeedback(false);
    await expect(relaunch()).resolves.toBe(false);
    useSettingsStore.getState().setAskForFeedback(true);
    await expect(relaunch()).resolves.toBe(true);
  });

  test('a change made while the launch read is running is not overwritten by the saved value', async () => {
    await secureStoreMock.setItemAsync('lume.askForFeedback', '1');
    await secureStoreMock.setItemAsync('lume.feedbackDontAskAgain', JSON.stringify(['goals']));
    const reading = hydrateFeedbackSettings();
    useSettingsStore.getState().setAskForFeedback(false);
    await reading;
    expect(useSettingsStore.getState().askForFeedback).toBe(false);
    expect(useSettingsStore.getState().dontAskAgain).toEqual(['goals']);
  });

  test('a sign-out while the launch read is running is not undone by the saved values', async () => {
    await secureStoreMock.setItemAsync('lume.askForFeedback', '0');
    await secureStoreMock.setItemAsync('lume.feedbackDontAskAgain', JSON.stringify(['goals']));
    const reading = hydrateFeedbackSettings();
    useSettingsStore.getState().reset();
    await reading;
    expect(useSettingsStore.getState().askForFeedback).toBe(true);
    expect(useSettingsStore.getState().dontAskAgain).toEqual([]);
  });
});

describe("Don't ask about this feature", () => {
  const NOW = Date.UTC(2026, 10, 27, 9, 0, 0);
  const SECOND_SESSION = { ...INITIAL_FEEDBACK_PROMPT_STATE, sessionCount: 2 };

  beforeEach(() => {
    secureStoreMock.__reset();
    useSettingsStore.getState().reset();
    jest.useFakeTimers({ now: NOW });
  });
  afterEach(() => jest.useRealTimers());

  /** The prompt rules as the chip runs them, on the settings in the store now. */
  const allowed = (feature: 'barcode_scan' | 'goals') => {
    const { askForFeedback, dontAskAgain } = useSettingsStore.getState();
    return canPromptFeature(SECOND_SESSION, feature, Date.now(), false, { askForFeedback, dontAskAgain });
  };

  test('blocks prompts for that feature only, and turning it off allows them again', () => {
    useSettingsStore.getState().setFeatureDontAskAgain('barcode_scan', true);
    expect(allowed('barcode_scan')).toEqual({ allowed: false, reason: 'dont_ask_again' });
    expect(allowed('goals')).toEqual({ allowed: true, reason: 'allowed' });

    useSettingsStore.getState().setFeatureDontAskAgain('barcode_scan', false);
    expect(allowed('barcode_scan')).toEqual({ allowed: true, reason: 'allowed' });
  });

  test('survives a relaunch, and sign-out clears it', async () => {
    useSettingsStore.getState().setFeatureDontAskAgain('goals', true);
    useSettingsStore.getState().setFeatureDontAskAgain('streaks', true);
    useSettingsStore.setState({ dontAskAgain: [] });
    await hydrateFeedbackSettings();
    expect(useSettingsStore.getState().dontAskAgain).toEqual(['goals', 'streaks']);

    useSettingsStore.getState().reset();
    expect(useSettingsStore.getState().dontAskAgain).toEqual([]);
  });

  test('after a failed launch read, a change to one feature keeps the other saved features', async () => {
    await secureStoreMock.setItemAsync('lume.feedbackDontAskAgain', JSON.stringify(['goals', 'streaks']));
    const read = jest.spyOn(secureStoreMock, 'getItemAsync').mockRejectedValue(new Error('keychain'));
    await hydrateFeedbackSettings();
    read.mockRestore();
    expect(useSettingsStore.getState().dontAskAgain).toEqual([]);

    useSettingsStore.getState().setFeatureDontAskAgain('barcode_scan', true);
    await jest.runAllTimersAsync();
    expect(useSettingsStore.getState().dontAskAgain).toEqual(['goals', 'streaks', 'barcode_scan']);
    await expect(secureStoreMock.getItemAsync('lume.feedbackDontAskAgain')).resolves.toBe(
      JSON.stringify(['goals', 'streaks', 'barcode_scan']),
    );
  });

  test('a change made while the launch read is running is kept after the read finishes', async () => {
    await secureStoreMock.setItemAsync('lume.feedbackDontAskAgain', JSON.stringify(['goals', 'streaks']));
    const reading = hydrateFeedbackSettings();
    useSettingsStore.getState().setFeatureDontAskAgain('goals', false);
    useSettingsStore.getState().setFeatureDontAskAgain('barcode_scan', true);
    await reading;
    expect(useSettingsStore.getState().dontAskAgain).toEqual(['streaks', 'barcode_scan']);
    await expect(secureStoreMock.getItemAsync('lume.feedbackDontAskAgain')).resolves.toBe(JSON.stringify(['streaks', 'barcode_scan']));
  });

  test('sign-out still clears the list and turns the switch back on, with a change waiting on the read', async () => {
    await secureStoreMock.setItemAsync('lume.askForFeedback', '0');
    await secureStoreMock.setItemAsync('lume.feedbackDontAskAgain', JSON.stringify(['goals']));
    const reading = hydrateFeedbackSettings();
    useSettingsStore.getState().setFeatureDontAskAgain('streaks', true);
    useSettingsStore.getState().reset();
    await reading;
    expect(useSettingsStore.getState().askForFeedback).toBe(true);
    expect(useSettingsStore.getState().dontAskAgain).toEqual([]);
  });

  test('a saved value that is not a list of known features reads as none', async () => {
    await secureStoreMock.setItemAsync('lume.feedbackDontAskAgain', JSON.stringify(['goals', 'retired_feature']));
    await hydrateFeedbackSettings();
    expect(useSettingsStore.getState().dontAskAgain).toEqual(['goals']);
    await secureStoreMock.setItemAsync('lume.feedbackDontAskAgain', '{not json');
    await hydrateFeedbackSettings();
    expect(useSettingsStore.getState().dontAskAgain).toEqual([]);
  });
});

// Row 31, round 256: property tests on the saved feedback settings. Seeded, so a failure replays.
describe('feedback settings properties', () => {
  const RUNS = 300;
  const ASK_KEY = 'lume.askForFeedback';
  const LIST_KEY = 'lume.feedbackDontAskAgain';
  const OTHER_ENTRIES: unknown[] = ['retired_feature', 'paywall', 'trial', '', 'GOALS', 1, null, true, {}, []];
  const MISFITS = ['{not json', '', 'null', '"goals"', '{"goals":true}', '1', 'true', '[', 'undefined'];
  const settings = () => useSettingsStore.getState();

  const forEachRun = async (check: (pick: Pick) => Promise<void>) => {
    for (let run = 0; run < RUNS; run++) {
      secureStoreMock.__reset();
      settings().reset();
      await check(pickFrom(256_000 + run));
    }
  };

  /** Known features, each at most once, in a random order. */
  const anyList = (pick: Pick): FeatureKey[] => {
    const left = FEATURE_KEYS.filter(() => pick([true, false]));
    const list: FeatureKey[] = [];
    while (left.length > 0) list.push(...left.splice(pick(left.map((_, i) => i)), 1));
    return list;
  };

  /** The saved values as the setters write them. */
  const save = (ask: boolean, list: readonly FeatureKey[]) => {
    settings().setAskForFeedback(ask);
    for (const feature of list) settings().setFeatureDontAskAgain(feature, true);
  };

  /** A fresh copy of the store module after a relaunch, on the same storage. */
  const relaunch = async () => {
    const secureStore = jest.requireActual('@/lib/storage/secureStore');
    let mod!: typeof import('@/lib/settings/store');
    jest.isolateModules(() => {
      jest.doMock('@/lib/storage/secureStore', () => secureStore);
      mod = jest.requireActual('@/lib/settings/store');
    });
    await mod.hydrateFeedbackSettings();
    const { askForFeedback, dontAskAgain } = mod.useSettingsStore.getState();
    return { askForFeedback, dontAskAgain };
  };

  test('valid saved values round trip unchanged, through a relaunch', async () => {
    await forEachRun(async (pick) => {
      const ask = pick([true, false]);
      const list = anyList(pick);
      save(ask, list);
      await expect(relaunch()).resolves.toEqual({ askForFeedback: ask, dontAskAgain: list });
    });
  });

  test('unknown entries in the saved list are dropped on read and not written back on the next save', async () => {
    await forEachRun(async (pick) => {
      const list = anyList(pick);
      const mixed = list.flatMap((feature) => (pick([true, false]) ? [pick(OTHER_ENTRIES), feature] : [feature]));
      await secureStoreMock.setItemAsync(LIST_KEY, JSON.stringify(mixed));
      await hydrateFeedbackSettings();
      expect(settings().dontAskAgain).toEqual(list);
      const feature = pick(FEATURE_KEYS);
      settings().setFeatureDontAskAgain(feature, true);
      const written: unknown[] = JSON.parse((await secureStoreMock.getItemAsync(LIST_KEY)) ?? 'null');
      expect(written).toEqual([...list.filter((key) => key !== feature), feature]);
    });
  });

  test('wrong-type saved values read as the defaults', async () => {
    await forEachRun(async (pick) => {
      await secureStoreMock.setItemAsync(ASK_KEY, pick(['1', '', 'false', 'off', '00', ' 0', 'null', '{}']));
      await secureStoreMock.setItemAsync(LIST_KEY, pick(MISFITS));
      await hydrateFeedbackSettings();
      expect({ askForFeedback: settings().askForFeedback, dontAskAgain: settings().dontAskAgain }).toEqual({
        askForFeedback: true,
        dontAskAgain: [],
      });
    });
  });

  test('a failed read gives the defaults and leaves the saved values as they were', async () => {
    await forEachRun(async (pick) => {
      const list = anyList(pick);
      await secureStoreMock.setItemAsync(ASK_KEY, '0');
      await secureStoreMock.setItemAsync(LIST_KEY, JSON.stringify(list));
      const read = jest.spyOn(secureStoreMock, 'getItemAsync').mockRejectedValue(new Error('keychain'));
      await hydrateFeedbackSettings();
      read.mockRestore();
      expect({ askForFeedback: settings().askForFeedback, dontAskAgain: settings().dontAskAgain }).toEqual({
        askForFeedback: true,
        dontAskAgain: [],
      });
      await expect(secureStoreMock.getItemAsync(ASK_KEY)).resolves.toBe('0');
      await expect(secureStoreMock.getItemAsync(LIST_KEY)).resolves.toBe(JSON.stringify(list));
    });
  });

  test('a failed write does not throw and keeps the value saved before it', async () => {
    await forEachRun(async (pick) => {
      const ask = pick([true, false]);
      const list = anyList(pick);
      save(ask, list);
      const write = jest.spyOn(secureStoreMock, 'setItemAsync').mockRejectedValue(new Error('keychain locked'));
      expect(() => {
        settings().setAskForFeedback(!ask);
        settings().setFeatureDontAskAgain(pick(FEATURE_KEYS), pick([true, false]));
      }).not.toThrow();
      await Promise.resolve();
      write.mockRestore();
      await expect(relaunch()).resolves.toEqual({ askForFeedback: ask, dontAskAgain: list });
    });
  });

  test('a setting changed while the launch read runs keeps the new value, merged with what was read', async () => {
    await forEachRun(async (pick) => {
      const ask = pick([true, false]);
      const list = anyList(pick);
      await secureStoreMock.setItemAsync(ASK_KEY, ask ? '1' : '0');
      await secureStoreMock.setItemAsync(LIST_KEY, JSON.stringify(list));
      const reading = hydrateFeedbackSettings();
      if (pick([true, false])) {
        settings().setAskForFeedback(!ask);
        await reading;
        expect({ askForFeedback: settings().askForFeedback, dontAskAgain: settings().dontAskAgain }).toEqual({
          askForFeedback: !ask,
          dontAskAgain: list,
        });
      } else {
        const feature = pick(FEATURE_KEYS);
        settings().setFeatureDontAskAgain(feature, true);
        await reading;
        const merged = [...list.filter((key) => key !== feature), feature];
        expect({ askForFeedback: settings().askForFeedback, dontAskAgain: settings().dontAskAgain }).toEqual({
          askForFeedback: ask,
          dontAskAgain: merged,
        });
        await expect(secureStoreMock.getItemAsync(LIST_KEY)).resolves.toBe(JSON.stringify(merged));
      }
    });
  });

  test('sign-out resets the switch to on and clears the list, even with the launch read still running', async () => {
    await forEachRun(async (pick) => {
      const list = anyList(pick);
      save(false, list);
      settings().setFeatureDontAskAgain(pick(FEATURE_KEYS), true);
      const reading = pick([true, false]) ? hydrateFeedbackSettings() : null;
      settings().reset();
      await reading;
      expect({ askForFeedback: settings().askForFeedback, dontAskAgain: settings().dontAskAgain }).toEqual({
        askForFeedback: true,
        dontAskAgain: [],
      });
    });
  });
});
