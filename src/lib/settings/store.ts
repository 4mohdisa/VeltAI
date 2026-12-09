// Settings store: macro split, units and language override are kept in memory only. Custom
// targets the user set, and the goal mode with them, are saved on the device per account.
import { create } from 'zustand';

import {
  DEFAULT_UNIT_PREFERENCES,
  IMPERIAL_PREFERENCES,
  METRIC_PREFERENCES,
  type UnitDimension,
  type UnitPreferences,
} from '@/lib/units';
import { mockUser } from '@/lib/mock/data';
import { isObject, withFields } from '@/lib/data/gymShapes';
import { useUserStore } from '@/lib/data/userStore';
import { deriveGoals } from '@/lib/goals/derive';
import { calorieFloor, withCalorieFloor } from '@/lib/onboarding/deriveTargets';
import { isFeatureKey, type FeatureKey } from '@/lib/feedback/features';
import { DEFAULT_NOTIFICATION_SETTINGS, type NotificationSettings, type QuietHours } from '@/lib/notifications/types';
import { deleteItem, getItem, readItem, setItem, STORAGE_KEYS } from '@/lib/storage/secureStore';
import type { Sex } from '@/lib/types';

// --- Goals ------------------------------------------------------------------
// All canonical: calories in kcal, macros in grams.
export type GoalMode = 'ai' | 'custom';
export type MacroSplitBy = 'grams' | 'percent';
export type MacroGoals = { calories: number; protein: number; carbs: number; fat: number; fibre: number };

/** The server's own view of entitlement (GET /api/subscription), mapped by
 *  entitlementFromApi. Null when the server has no opinion yet — see
 *  hydrateSubscription in @/lib/data/hooks. */
export type ServerEntitlement = { isActive: boolean; status: string } | null;

/** No measurements, no targets: every figure is 0 rather than one derived from blanks. */
export const NO_GOALS: MacroGoals = { calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 };

/** The recommendation — derived from the user's onboarding profile (Task 2),
 *  no longer a hardcoded mock target. Stays editable via the custom override. */
export function aiGoals(): MacroGoals {
  return deriveGoals(useUserStore.getState().profile) ?? NO_GOALS;
}

const seedUnits: UnitPreferences =
  mockUser.units === 'imperial' ? IMPERIAL_PREFERENCES : mockUser.units === 'metric' ? METRIC_PREFERENCES : DEFAULT_UNIT_PREFERENCES;

type SettingsState = {
  units: UnitPreferences;
  // null = follow the device language (System default); a code = manual override.
  languageOverride: string | null;
  goalMode: GoalMode;
  customGoals: MacroGoals;
  /** The custom targets hold numbers the user set, not only the recommendation they start
   *  from; they are kept through a look at the recommendation and back. */
  customGoalsSet: boolean;
  /** The custom calorie target was raised to the floor by a change of sex; cleared once
   *  the user sets calories or goes back to the recommendation. */
  calorieRaised: boolean;
  /** The signed-in user's goals row from GET /api/goals, mapped by
   *  goalsFromApi; null before hydration lands or when no row exists yet.
   *  Read by useEffectiveGoals() ahead of the local derivation. */
  serverGoals: MacroGoals | null;
  /** The signed-in user's entitlement from GET /api/subscription, mapped by
   *  entitlementFromApi. Null before hydration lands or when the server has
   *  no row yet — the Subscription screen then keeps RevenueCat's own view. */
  serverEntitlement: ServerEntitlement;
  macroSplitBy: MacroSplitBy;
  notifications: NotificationSettings;
  // First-party product analytics (OPT-IN as of 2026-08-09 — DECISIONS.md).
  // Defaults to false: nothing is collected until the user answers the
  // consolidated disclosure in src/lib/ai/consent.ts. Off → track() no-ops and
  // buffered events are discarded (src/lib/analytics).
  analyticsEnabled: boolean;
  /** Whether Health data may be read. Off until the user turns it on, and off again
   *  after sign-out: nothing is read from Health while it is off. */
  appleHealthEnabled: boolean;
  /** Whether feature feedback chips may show. On until the user turns it off. */
  askForFeedback: boolean;
  /** Features the user asked not to be asked about; their chips never show. */
  dontAskAgain: FeatureKey[];

  setSystem: (system: 'metric' | 'imperial') => void;
  setUnit: (dimension: UnitDimension, value: string) => void;
  setLanguage: (lang: string | null) => void; // null → System default

  setGoalMode: (mode: GoalMode) => void;
  setCustomGoals: (patch: Partial<MacroGoals>) => void;
  setServerGoals: (goals: MacroGoals | null) => void;
  setServerEntitlement: (entitlement: ServerEntitlement) => void;
  setMacroSplitBy: (by: MacroSplitBy) => void;
  /** Saved on the device at once, or after the saved settings are read if they are not
   *  known; re-read by hydrateNotificationSettings. Resolves whether the device then holds
   *  every change made. */
  setNotifications: (patch: Partial<NotificationSettings>) => Promise<boolean>;
  /** Custom targets back to the recommendation AI mode shows: the server's goals row, else the local derivation, else unchanged. */
  resetGoalsToAi: () => void;
  setAnalyticsEnabled: (enabled: boolean) => void;
  setAppleHealthEnabled: (enabled: boolean) => void;
  /** Saved on the device at once; re-read at launch by hydrateAskForFeedback. */
  setAskForFeedback: (on: boolean) => void;
  /** Adds or removes one feature from dontAskAgain. Saved on the device at once, or after
   *  the saved list is read if it is not known, so the other saved features are kept. */
  setFeatureDontAskAgain: (feature: FeatureKey, value: boolean) => void;
  /** Sign-out: back to defaults. */
  reset: () => void;
};

export const useSettingsStore = create<SettingsState>((set, get) => ({
  units: seedUnits,
  languageOverride: null,
  goalMode: 'ai',
  customGoals: aiGoals(), // seeds custom fields with the derived recommendation
  customGoalsSet: false,
  calorieRaised: false,
  serverGoals: null,
  serverEntitlement: null,
  macroSplitBy: 'grams',
  notifications: DEFAULT_NOTIFICATION_SETTINGS,
  analyticsEnabled: false,
  appleHealthEnabled: false,
  askForFeedback: true,
  dontAskAgain: [],

  setSystem: (system) => set({ units: system === 'imperial' ? IMPERIAL_PREFERENCES : METRIC_PREFERENCES }),
  setUnit: (dimension, value) =>
    set((s) => ({ units: { ...s.units, [dimension]: value } as UnitPreferences })),
  setLanguage: (languageOverride) => set({ languageOverride }),

  setGoalMode: (goalMode) => set({ goalMode }),
  // Calorie safety (1.4.1): a custom target outside the safe band is clamped —
  // the app must never store a starvation-level (or absurd) goal. The floor is
  // sex-aware and read from the profile (see clampCalories); PUT /api/goals
  // enforces the same band from the stored onboarding sex. A target inside the band is
  // kept unrounded, so one typed in kJ reads back as typed: 6,277 kJ is 1,500.2 kcal,
  // and as a whole 1,500 it read back as 6,276.
  setCustomGoals: (patch) =>
    set((s) => ({
      customGoals: {
        ...s.customGoals,
        ...patch,
        ...(patch.calories != null ? { calories: inBandCalories(patch.calories) } : {}),
      },
      customGoalsSet: true,
      ...(patch.calories != null && { calorieRaised: false }),
    })),
  setServerGoals: (serverGoals) => set({ serverGoals }),
  setServerEntitlement: (serverEntitlement) => set({ serverEntitlement }),
  setMacroSplitBy: (macroSplitBy) => set({ macroSplitBy }),
  setNotifications: (patch) => {
    const { notifications } = get();
    set({ notifications: { ...notifications, ...patch } });
    unsaved = withPatch(unsaved, patch, notifications);
    return saveNotificationSettings().then(() => Object.keys(unsaved).length === 0);
  },
  // With no server row and no measurements there is no recommendation: the custom targets stay, never zeros.
  resetGoalsToAi: () =>
    set((s) => ({
      customGoals: s.serverGoals ?? deriveGoals(useUserStore.getState().profile) ?? s.customGoals,
      customGoalsSet: false,
      calorieRaised: false,
    })),
  setAnalyticsEnabled: (analyticsEnabled) => {
    set({ analyticsEnabled });
    // The privacy choice must survive restarts — persisted immediately,
    // re-read by initAnalytics() on the next launch. Under opt-in only an
    // explicit '1' turns collection back on; '0' and absent both mean no.
    void setItem(STORAGE_KEYS.analyticsEnabled, analyticsEnabled ? '1' : '0');
  },
  setAppleHealthEnabled: (appleHealthEnabled) => set({ appleHealthEnabled }),
  setAskForFeedback: (askForFeedback) => {
    feedbackEdits.askForFeedback += 1;
    set({ askForFeedback });
    void setItem(STORAGE_KEYS.askForFeedback, askForFeedback ? '1' : '0');
  },
  setFeatureDontAskAgain: (feature, value) => {
    dontAskChanges = { ...dontAskChanges, [feature]: value };
    set({ dontAskAgain: withDontAsk(get().dontAskAgain, { [feature]: value }) });
    void (dontAskUnread || dontAskReading ? hydrateDontAskAgain() : writeDontAskAgain());
  },
  // Sign-out: back to defaults, analyticsEnabled INCLUDED. Under opt-out this
  // field was deliberately excluded so a sign-out could not re-enable
  // collection; under opt-in (2026-08-09) the default is false, so resetting it
  // is the safe direction and leaving it set would carry one account's consent
  // onto the next. resetRegistry deletes the persisted key to match.
  reset: () => {
    // Cleared on purpose, read or not; a read still running must not bring them back.
    unread = false;
    unsaved = {};
    reading = null;
    feedbackEdits.askForFeedback += 1;
    dontAskUnread = false;
    dontAskChanges = {};
    dontAskReading = null;
    // Sign-out: this account's saved custom goals go, read back or not.
    if (goalsAccount !== undefined) void deleteItem(customGoalsKey(goalsAccount));
    goalsAccount = undefined;
    set({
      units: seedUnits,
      languageOverride: null,
      goalMode: 'ai',
      customGoals: aiGoals(),
      customGoalsSet: false,
      calorieRaised: false,
      serverGoals: null,
      serverEntitlement: null,
      macroSplitBy: 'grams',
      notifications: DEFAULT_NOTIFICATION_SETTINGS,
      analyticsEnabled: false,
      appleHealthEnabled: false,
      askForFeedback: true,
      dontAskAgain: [],
    });
  },
}));

// Calorie safety (1.4.1): the floor follows the profile's sex, so a custom target set
// under one sex can sit below the floor of another. A change of sex raises it to the new
// floor and never lowers it, with protein, carbs and fat split from it as the recommendation
// would; with no measurements to split from, the user's grams stay. Custom mode, or the
// user's own numbers kept behind the recommendation: the recommendation is floored where it
// is made.
useUserStore.subscribe((user, was) => {
  if (user.profile.sex === was.profile.sex) return;
  const { goalMode, customGoals, customGoalsSet } = useSettingsStore.getState();
  const calories = withCalorieFloor(user.profile.sex, customGoals.calories);
  if ((goalMode === 'custom' || customGoalsSet) && calories !== customGoals.calories) {
    const split = deriveGoals(user.profile, calories);
    const macros = split && { protein: split.protein, carbs: split.carbs, fat: split.fat };
    useSettingsStore.setState({ customGoals: { ...customGoals, ...macros, calories }, calorieRaised: true });
  }
});

// --- Saved custom goals -------------------------------------------------------

// The signed in account, from the moment its saved custom goals are asked for. Nothing is
// saved or deleted without one.
let goalsAccount: string | undefined;
const customGoalsKey = (account: string): string => `${STORAGE_KEYS.customGoals}.${account}`;

const isAmount = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isSavedCustomGoals = withFields({
  mode: (v) => v === 'ai' || v === 'custom',
  goals: withFields({ calories: isAmount, protein: isAmount, carbs: isAmount, fat: isAmount, fibre: isAmount }),
});

function savedCustomGoals(raw: string | null): { mode: GoalMode; goals: MacroGoals } | null {
  try {
    const saved: unknown = JSON.parse(raw ?? 'null');
    return isSavedCustomGoals(saved) ? (saved as { mode: GoalMode; goals: MacroGoals }) : null;
  } catch {
    return null;
  }
}

// Targets the user set are saved as they change, with the mode they are used in. Reset to
// recommended deletes them: there is nothing of the user's left to keep.
useSettingsStore.subscribe((s, was) => {
  if (goalsAccount === undefined) return;
  if (s.customGoals === was.customGoals && s.customGoalsSet === was.customGoalsSet && s.goalMode === was.goalMode) return;
  if (s.customGoalsSet) void setItem(customGoalsKey(goalsAccount), JSON.stringify({ mode: s.goalMode, goals: s.customGoals }));
  else if (was.customGoalsSet) void deleteItem(customGoalsKey(goalsAccount));
});

/** Brings back the custom targets `account` set on this device, and the mode they were used
 *  in, at sign-in or launch. Nothing saved, or something unreadable, leaves the
 *  recommendation; targets set while the read ran are kept. Called once the last account's
 *  state is gone (dropOtherAccount in @/lib/data/session). */
export async function hydrateCustomGoals(account: string): Promise<void> {
  goalsAccount = account;
  const saved = savedCustomGoals(await getItem(customGoalsKey(account)));
  if (!saved || goalsAccount !== account || useSettingsStore.getState().customGoalsSet) return;
  useSettingsStore.setState({
    goalMode: saved.mode,
    customGoals: { ...saved.goals, calories: inBandCalories(saved.goals.calories) },
    customGoalsSet: true,
  });
}

// Counts the user's changes to "Ask me for feedback", and sign-outs, so a launch read that
// was already running when one happened does not put the older saved value back.
const feedbackEdits = { askForFeedback: 0 };

/** Re-applies the saved feedback settings at launch. Only a saved '0' turns "Ask me for
 *  feedback" off; nothing saved, an unreadable value or a failed read leaves it on, and a
 *  change made while the read was running keeps the user's value. Don't ask again is read by
 *  hydrateDontAskAgain. */
export async function hydrateFeedbackSettings(): Promise<void> {
  const before = feedbackEdits.askForFeedback;
  const [ask] = await Promise.all([getItem(STORAGE_KEYS.askForFeedback), hydrateDontAskAgain()]);
  if (feedbackEdits.askForFeedback === before) useSettingsStore.setState({ askForFeedback: ask !== '0' });
}

// The saved don't-ask list is not known (the last read failed, or none has finished), so it
// must not be written over.
let dontAskUnread = true;
// Per feature changes the Keychain may not hold yet.
let dontAskChanges: Partial<Record<FeatureKey, boolean>> = {};
let dontAskReading: Promise<void> | null = null;

/** `list` with each changed feature added (true, at the end) or removed (false). */
const withDontAsk = (list: FeatureKey[], changes: Partial<Record<FeatureKey, boolean>>): FeatureKey[] =>
  (Object.entries(changes) as [FeatureKey, boolean][]).reduce(
    (next, [feature, on]) => [...next.filter((key) => key !== feature), ...(on ? [feature] : [])],
    list,
  );

async function writeDontAskAgain(): Promise<void> {
  const writing = dontAskChanges;
  const landed = await setItem(STORAGE_KEYS.feedbackDontAskAgain, JSON.stringify(useSettingsStore.getState().dontAskAgain));
  if (landed && dontAskChanges === writing) dontAskChanges = {};
}

/** Reads the saved don't-ask list (the feature keys this build knows; anything unreadable is
 *  none) under any change not saved yet, which it then saves. A failed read keeps the list on
 *  screen and writes nothing. Overlapping calls share one read; a sign-out drops it. */
function hydrateDontAskAgain(): Promise<void> {
  if (dontAskReading) return dontAskReading;
  const run: Promise<void> = readItem(STORAGE_KEYS.feedbackDontAskAgain)
    .catch(() => undefined)
    .then(async (raw) => {
      if (dontAskReading !== run) return;
      dontAskReading = null;
      dontAskUnread = raw === undefined;
      if (raw === undefined) return;
      useSettingsStore.setState({ dontAskAgain: withDontAsk(savedFeatureKeys(raw), dontAskChanges) });
      if (Object.keys(dontAskChanges).length > 0) await writeDontAskAgain();
    });
  dontAskReading = run;
  return run;
}

function savedFeatureKeys(raw: string | null): FeatureKey[] {
  try {
    const saved: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(saved) ? saved.filter(isFeatureKey) : [];
  } catch {
    return [];
  }
}

// --- Saved notification settings ----------------------------------------------

/** Only what the user changed: a switch or a time they left alone is not in it. */
type NotificationChanges = {
  enabled?: Partial<NotificationSettings['enabled']>;
  quietHours?: Partial<QuietHours> | null;
  promotionalOptIn?: boolean;
};

// The saved settings are not known (the last read failed, or none has finished), so
// they must not be written over.
let unread = true;
// Changes the Keychain may not hold yet.
let unsaved: NotificationChanges = {};
let reading: Promise<boolean> | null = null;

const changedEntries = <T extends object>(next: T, current: T | null): Partial<T> =>
  Object.fromEntries(Object.entries(next).filter(([key, value]) => value !== current?.[key as keyof T])) as Partial<T>;

/** Adds what `patch` changes in `current`, the settings on screen when it was made. */
function withPatch(
  changes: NotificationChanges,
  { enabled, quietHours, promotionalOptIn }: Partial<NotificationSettings>,
  current: NotificationSettings,
): NotificationChanges {
  return {
    ...changes,
    ...(enabled && { enabled: { ...changes.enabled, ...changedEntries(enabled, current.enabled) } }),
    ...(quietHours && { quietHours: { ...changes.quietHours, ...changedEntries(quietHours, current.quietHours) } }),
    ...(quietHours === null && { quietHours }),
    ...(promotionalOptIn !== undefined && { promotionalOptIn }),
  };
}

/** A changed time that meets the saved other one leaves no window, so the saved one stays. */
function withQuietHours(saved: QuietHours | null, changes: NotificationChanges['quietHours']): QuietHours | null {
  if (!changes) return changes === null ? null : saved;
  const { start, end } = { ...saved, ...changes };
  return start === undefined || end === undefined || start === end ? saved : { start, end };
}

function withChanges(saved: NotificationSettings, changes: NotificationChanges): NotificationSettings {
  return {
    enabled: { ...saved.enabled, ...changes.enabled },
    quietHours: withQuietHours(saved.quietHours, changes.quietHours),
    promotionalOptIn: changes.promotionalOptIn ?? saved.promotionalOptIn,
  };
}

/** A whole minute of the day, 0 to 1439. */
const isMinute = (v: unknown) => Number.isInteger(v) && (v as number) >= 0 && (v as number) < 24 * 60;
const isWindow = withFields({ start: isMinute, end: isMinute });
/** A window the scheduler acts on: one that starts where it ends would be no window. */
const isQuietHours = (v: unknown): v is QuietHours => isWindow(v) && (v as QuietHours).start !== (v as QuietHours).end;

/** Each switch as saved when it is a boolean, and as its default otherwise. */
function switchesFrom(saved: unknown): NotificationSettings['enabled'] {
  const fields = isObject(saved) ? saved : {};
  return Object.fromEntries(
    Object.entries(DEFAULT_NOTIFICATION_SETTINGS.enabled).map(([key, on]) => [key, typeof fields[key] === 'boolean' ? fields[key] : on]),
  ) as NotificationSettings['enabled'];
}

/** Null when nothing usable is saved. Quiet hours saved null stay off; any other
 *  value that is not a whole window, or starts where it ends, is read as the default one. */
function parseNotificationSettings(raw: string | null): NotificationSettings | null {
  try {
    const saved = JSON.parse(raw ?? 'null') as Partial<NotificationSettings> | null;
    return (
      saved && {
        enabled: switchesFrom(saved.enabled),
        quietHours:
          saved.quietHours === null || isQuietHours(saved.quietHours) ? saved.quietHours : DEFAULT_NOTIFICATION_SETTINGS.quietHours,
        promotionalOptIn: saved.promotionalOptIn === true,
      }
    );
  } catch {
    return null;
  }
}

async function writeNotificationSettings(): Promise<void> {
  const writing = unsaved;
  const landed = await setItem(
    STORAGE_KEYS.notificationSettings,
    JSON.stringify(useSettingsStore.getState().notifications),
  );
  if (landed && unsaved === writing) unsaved = {};
}

/** Settings that are not known, or still being read, are read first. */
const saveNotificationSettings = (): Promise<unknown> =>
  unread || reading ? hydrateNotificationSettings() : writeNotificationSettings();

/** Re-applies the saved notification settings (the store re-seeds to defaults on
 *  every launch), under any change not saved yet, which it then saves. A failed read
 *  keeps the settings on screen. Anything missing falls back to the defaults, so
 *  promotional stays off unless the user opted in. Overlapping calls share one read.
 *  Resolves false when the read failed or a sign-out overtook it. */
export function hydrateNotificationSettings(): Promise<boolean> {
  if (reading) return reading;
  const saved = readItem(STORAGE_KEYS.notificationSettings).catch(() => undefined);
  const run: Promise<boolean> = saved.then(async (raw) => {
    if (reading !== run) return false; // signed out meanwhile
    reading = null;
    unread = raw === undefined;
    if (raw === undefined) return false;
    const settings = parseNotificationSettings(raw);
    if (settings) useSettingsStore.setState({ notifications: withChanges(settings, unsaved) });
    if (Object.keys(unsaved).length > 0) await writeNotificationSettings();
    return true;
  });
  reading = run;
  return run;
}

/** Safety band for a daily calorie target (see PUT /api/goals server-side). */
export const CALORIE_TARGET_MIN = 1200;
export const CALORIE_TARGET_MAX = 10000;

/**
 * Clamp a manually-entered calorie target into the SAME band the server
 * enforces. The floor is sex-aware (male 1500 / female 1200 / unspecified 1500),
 * matching `calorieFloor` on both sides of the wire.
 *
 * Found on a real simulator run, 2026-08-06: this used to clamp to a flat
 * 1200 while the server floor had become sex-aware, so a male user who
 * adjusted their target to 1200–1499 was allowed to save it here and then hit
 * a 400 from the server — which, on the onboarding targets screen, means
 * onboarding cannot be completed at all. A client floor must never be LOWER
 * than the server's.
 *
 * `sex` is explicit where the caller knows it better than the profile store
 * does — during onboarding the answers live in the onboarding store and the
 * profile still holds its default.
 */
export function clampCalories(n: number, sex?: Sex): number {
  return Math.min(CALORIE_TARGET_MAX, withCalorieFloor(sex ?? useUserStore.getState().profile.sex, Math.round(n)));
}

/** `n` as given when it is inside the band for the profile's sex, else clampCalories(n). */
function inBandCalories(n: number): number {
  const sex = useUserStore.getState().profile.sex;
  return n >= calorieFloor(sex) && n <= CALORIE_TARGET_MAX ? n : clampCalories(n, sex);
}

// --- Selectors --------------------------------------------------------------

/** The macro/calorie targets the app should actually use right now. Reactive to
 *  the goal mode, the custom values, the server's own goals row, and the user
 *  profile (so the derived recommendation updates when onboarding writes the
 *  user's real numbers). In 'ai' mode the server's goals row wins once
 *  hydrateGoals() has landed one — that row is what PUT /api/goals and
 *  onboarding both write, so it is the one real source of truth; this local
 *  derivation is only the fallback for no server row yet. Null in 'ai' mode when
 *  neither exists: the profile has no measurements to derive from. */
export function useEffectiveGoals(): MacroGoals | null {
  const mode = useSettingsStore((s) => s.goalMode);
  const customGoals = useSettingsStore((s) => s.customGoals);
  const serverGoals = useSettingsStore((s) => s.serverGoals);
  const profile = useUserStore((s) => s.profile);
  if (mode === 'custom') return customGoals;
  return serverGoals ?? deriveGoals(profile);
}

export function useUnitPreferences(): UnitPreferences {
  return useSettingsStore((s) => s.units);
}
