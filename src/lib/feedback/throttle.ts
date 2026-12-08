// Row 14a · When a feature feedback prompt may show. Pure logic: every time is
// the `now` the caller passes in, so the rules run under a fake clock in tests.
import type { FeatureKey } from './features';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const FEATURE_COOLDOWN_MS = 30 * DAY_MS;
const DAILY_LIMIT_MS = DAY_MS;

export type FeedbackPromptState = {
  sessionCount: number;
  lastPromptAt: number | null;
  lastPromptByFeature: Partial<Record<FeatureKey, number>>;
};

/** The user's own choices from Settings: the "Ask me for feedback" switch and the features
 *  they asked not to be asked about. Kept in the settings store, not in this record. */
export type FeedbackPrefs = { askForFeedback: boolean; dontAskAgain: readonly FeatureKey[] };

export const INITIAL_FEEDBACK_PROMPT_STATE: FeedbackPromptState = {
  sessionCount: 0,
  lastPromptAt: null,
  lastPromptByFeature: {},
};

export type PromptReason =
  | 'disabled'
  | 'first_session'
  | 'during_action'
  | 'dont_ask_again'
  | 'feature_cooldown'
  | 'daily_limit'
  | 'allowed';

/** The state with every saved prompt time later than `now` moved back to `now`, so a device
 *  clock set backwards blocks for at most one normal cooldown. The input is not changed. */
export function clampToNow(state: FeedbackPromptState, now: number): FeedbackPromptState {
  const byFeature: Partial<Record<FeatureKey, number>> = {};
  for (const [feature, at] of Object.entries(state.lastPromptByFeature) as [FeatureKey, number][]) {
    byFeature[feature] = Math.min(at, now);
  }
  return {
    ...state,
    lastPromptAt: state.lastPromptAt === null ? null : Math.min(state.lastPromptAt, now),
    lastPromptByFeature: byFeature,
  };
}

/** The first rule that blocks the prompt, in order, or allowed. The "Ask me for feedback"
 *  switch is checked before every other rule. */
function reasonFor(
  saved: FeedbackPromptState,
  feature: FeatureKey,
  now: number,
  duringAction: boolean,
  prefs: FeedbackPrefs,
): PromptReason {
  const state = clampToNow(saved, now);
  if (!prefs.askForFeedback) return 'disabled';
  if (state.sessionCount < 2) return 'first_session';
  if (duringAction) return 'during_action';
  if (prefs.dontAskAgain.includes(feature)) return 'dont_ask_again';
  const lastForFeature = state.lastPromptByFeature[feature];
  if (lastForFeature !== undefined && now - lastForFeature < FEATURE_COOLDOWN_MS) return 'feature_cooldown';
  if (state.lastPromptAt !== null && now - state.lastPromptAt < DAILY_LIMIT_MS) return 'daily_limit';
  return 'allowed';
}

export function canPromptFeature(
  state: FeedbackPromptState,
  feature: FeatureKey,
  now: number,
  duringAction: boolean,
  prefs: FeedbackPrefs,
): { allowed: boolean; reason: PromptReason } {
  const reason = reasonFor(state, feature, now, duringAction, prefs);
  return { allowed: reason === 'allowed', reason };
}

/** Whether the user may rate `feature` from Settings. They opened the screen
 *  themselves, so the rules that only hold back an unasked prompt (first session,
 *  the "Ask me for feedback" switch, don't ask again) do not apply. The 30 day
 *  feature cooldown and the rolling 24 hour limit do, so a chip shown earlier that
 *  day blocks a rating here until 24 hours have passed. */
export function canRateFeature(state: FeedbackPromptState, feature: FeatureKey, now: number): boolean {
  return canPromptFeature({ ...state, sessionCount: 2 }, feature, now, false, { askForFeedback: true, dontAskAgain: [] }).allowed;
}

/** A new state with the prompt for `feature` recorded at `now`; the input is not changed. */
export function recordPrompt(state: FeedbackPromptState, feature: FeatureKey, now: number): FeedbackPromptState {
  return {
    ...state,
    lastPromptAt: now,
    lastPromptByFeature: { ...state.lastPromptByFeature, [feature]: now },
  };
}
