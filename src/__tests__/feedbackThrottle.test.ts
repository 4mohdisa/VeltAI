// PHASE4_ROWS.md row 14a, step 1: the feature feedback throttle
// (src/lib/feedback/throttle.ts). Pure logic under a fake clock: every time is
// an explicit epoch value, and the module never reads the system clock.
import { AFTER_PURCHASE_FEATURE_KEYS, FEATURE_KEYS } from '@/lib/feedback/features';
import {
  canPromptFeature,
  canRateFeature,
  clampToNow,
  INITIAL_FEEDBACK_PROMPT_STATE,
  recordPrompt,
  type FeedbackPrefs,
  type FeedbackPromptState,
} from '@/lib/feedback/throttle';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const T0 = Date.UTC(2026, 10, 1, 9, 0, 0);

/** A second-session user who has never been asked. */
const ready = (over: Partial<FeedbackPromptState> = {}): FeedbackPromptState => ({
  ...INITIAL_FEEDBACK_PROMPT_STATE,
  sessionCount: 2,
  ...over,
});

/** Asked for feedback, no feature excluded: the defaults in Settings. */
const ASK: FeedbackPrefs = { askForFeedback: true, dontAskAgain: [] };
const OFF: FeedbackPrefs = { ...ASK, askForFeedback: false };

const reason = (state: FeedbackPromptState, now = T0, duringAction = false, prefs = ASK) =>
  canPromptFeature(state, 'barcode_scan', now, duringAction, prefs);

describe('feature keys', () => {
  test('the after-purchase keys are kept out of the in-use list', () => {
    expect(FEATURE_KEYS).toHaveLength(11);
    expect(FEATURE_KEYS).not.toEqual(expect.arrayContaining(['paywall']));
    expect(FEATURE_KEYS).not.toEqual(expect.arrayContaining(['trial']));
    expect(AFTER_PURCHASE_FEATURE_KEYS).toEqual(['paywall', 'trial']);
  });
});

describe('canPromptFeature', () => {
  test('allowed for a second-session user never asked before', () => {
    expect(reason(ready())).toEqual({ allowed: true, reason: 'allowed' });
  });

  test('disabled when Ask me for feedback is off, before every other rule', () => {
    expect(reason(ready(), T0, false, OFF)).toEqual({ allowed: false, reason: 'disabled' });
    expect(reason(INITIAL_FEEDBACK_PROMPT_STATE, T0, true, OFF).reason).toBe('disabled');
    expect(reason(ready({ lastPromptAt: T0, lastPromptByFeature: { barcode_scan: T0 } }), T0, false, OFF).reason).toBe('disabled');
    expect(reason(ready(), T0, false, { ...OFF, dontAskAgain: ['barcode_scan'] }).reason).toBe('disabled');
  });

  test('allowed when Ask me for feedback is on and no other rule holds', () => {
    expect(reason(ready(), T0, false, ASK)).toEqual({ allowed: true, reason: 'allowed' });
  });

  test('first_session until the second session', () => {
    expect(reason(ready({ sessionCount: 0 }))).toEqual({ allowed: false, reason: 'first_session' });
    expect(reason(ready({ sessionCount: 1 }))).toEqual({ allowed: false, reason: 'first_session' });
    expect(reason(ready({ sessionCount: 2 })).allowed).toBe(true);
  });

  test('during_action while the user is mid action', () => {
    expect(reason(ready(), T0, true)).toEqual({ allowed: false, reason: 'during_action' });
  });

  test('dont_ask_again blocks only the features listed', () => {
    const prefs = { ...ASK, dontAskAgain: ['barcode_scan' as const] };
    expect(reason(ready(), T0, false, prefs)).toEqual({ allowed: false, reason: 'dont_ask_again' });
    expect(canPromptFeature(ready(), 'photo_scan', T0, false, prefs)).toEqual({ allowed: true, reason: 'allowed' });
  });

  test('feature_cooldown until exactly 30 days after that feature was asked', () => {
    const state = ready({ lastPromptByFeature: { barcode_scan: T0 } });
    expect(reason(state, T0 + 30 * DAY - 1)).toEqual({ allowed: false, reason: 'feature_cooldown' });
    expect(reason(state, T0 + 30 * DAY)).toEqual({ allowed: true, reason: 'allowed' });
  });

  test('a feature asked 29 days ago is still blocked, and one asked 31 days ago is allowed', () => {
    expect(reason(ready({ lastPromptByFeature: { barcode_scan: T0 - 29 * DAY } }))).toEqual({
      allowed: false,
      reason: 'feature_cooldown',
    });
    expect(reason(ready({ lastPromptByFeature: { barcode_scan: T0 - 31 * DAY } }))).toEqual({
      allowed: true,
      reason: 'allowed',
    });
  });

  test('the cooldown of one feature does not block another', () => {
    const state = ready({ lastPromptByFeature: { barcode_scan: T0 - 2 * DAY } });
    expect(canPromptFeature(state, 'gym_session', T0, false, ASK).allowed).toBe(true);
  });

  test('daily_limit until exactly 24 hours after any prompt', () => {
    const state = ready({ lastPromptAt: T0 });
    expect(reason(state, T0 + DAY - 1)).toEqual({ allowed: false, reason: 'daily_limit' });
    expect(reason(state, T0 + DAY)).toEqual({ allowed: true, reason: 'allowed' });
  });

  test('a new day at midnight in Adelaide does not reset the limit: it is a rolling 24 hours', () => {
    // 23:30 and 00:30 Adelaide summer time (UTC+10:30), on 1 and 2 November.
    const lateNight = Date.UTC(2026, 10, 1, 13, 0, 0);
    const afterMidnight = Date.UTC(2026, 10, 1, 14, 0, 0);
    const adelaide = new Intl.DateTimeFormat('en-AU', {
      timeZone: 'Australia/Adelaide',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    expect(adelaide.format(lateNight)).toBe('1, 23:30');
    expect(adelaide.format(afterMidnight)).toBe('2, 00:30');

    const state = recordPrompt(ready(), 'barcode_scan', lateNight);
    // The same feature is held by its 30 day cooldown first; another feature reaches the daily limit.
    expect(reason(state, afterMidnight).allowed).toBe(false);
    expect(canPromptFeature(state, 'goals', afterMidnight, false, ASK)).toEqual({ allowed: false, reason: 'daily_limit' });
  });
});

describe('a device clock set backwards', () => {
  test('a prompt saved an hour ahead blocks for one cooldown from the current clock, then not', () => {
    const ahead = ready({ lastPromptByFeature: { barcode_scan: T0 + HOUR } });
    expect(reason(ahead, T0)).toEqual({ allowed: false, reason: 'feature_cooldown' });
    // recordLaunch saves the clamped state, so later checks count from the current clock.
    const relaunched = clampToNow(ahead, T0);
    expect(reason(relaunched, T0 + 30 * DAY - 1)).toEqual({ allowed: false, reason: 'feature_cooldown' });
    expect(reason(relaunched, T0 + 30 * DAY)).toEqual({ allowed: true, reason: 'allowed' });
  });

  test('a prompt saved a year ahead does not block for a year', () => {
    const relaunched = clampToNow(ready({ lastPromptByFeature: { barcode_scan: T0 + 365 * DAY } }), T0);
    expect(reason(relaunched, T0 + 30 * DAY).allowed).toBe(true);
  });

  test('the once a day limit still holds after the clock goes back', () => {
    const ahead = ready({ lastPromptAt: T0 + 5 * DAY });
    expect(canPromptFeature(ahead, 'goals', T0, false, ASK)).toEqual({ allowed: false, reason: 'daily_limit' });
    const relaunched = clampToNow(ahead, T0);
    expect(canPromptFeature(relaunched, 'goals', T0 + DAY - 1, false, ASK).reason).toBe('daily_limit');
    expect(canPromptFeature(relaunched, 'goals', T0 + DAY, false, ASK)).toEqual({ allowed: true, reason: 'allowed' });
  });

  test('past times are left exactly as they are', () => {
    const past = ready({ lastPromptAt: T0 - DAY, lastPromptByFeature: { barcode_scan: T0 - 29 * DAY, goals: T0 - 31 * DAY } });
    expect(clampToNow(past, T0)).toEqual(past);
    expect(clampToNow(ready(), T0)).toEqual(ready());
  });
});

describe('recordPrompt', () => {
  test('returns a new state with the prompt recorded and leaves the input unchanged', () => {
    const input = ready({ lastPromptByFeature: { goals: T0 - 40 * DAY } });
    const snapshot = structuredClone(input);

    const next = recordPrompt(input, 'barcode_scan', T0);

    expect(next).toEqual({
      ...snapshot,
      lastPromptAt: T0,
      lastPromptByFeature: { goals: T0 - 40 * DAY, barcode_scan: T0 },
    });
    expect(next).not.toBe(input);
    expect(next.lastPromptByFeature).not.toBe(input.lastPromptByFeature);
    expect(input).toEqual(snapshot);
  });

  test('a recorded prompt then blocks that feature and, for a day, every other one', () => {
    const next = recordPrompt(ready(), 'barcode_scan', T0);
    expect(reason(next, T0 + HOUR).reason).toBe('feature_cooldown');
    expect(canPromptFeature(next, 'goals', T0 + HOUR, false, ASK).reason).toBe('daily_limit');
    expect(canPromptFeature(next, 'goals', T0 + DAY, false, ASK).allowed).toBe(true);
  });
});

describe('rating from Settings', () => {
  test('the first session does not block it', () => {
    expect(canRateFeature(INITIAL_FEEDBACK_PROMPT_STATE, 'barcode_scan', T0)).toBe(true);
  });

  test('the 30 day and one a day rules do', () => {
    const rated = recordPrompt(INITIAL_FEEDBACK_PROMPT_STATE, 'barcode_scan', T0);
    expect(canRateFeature(rated, 'goals', T0 + DAY - 1)).toBe(false);
    expect(canRateFeature(rated, 'goals', T0 + DAY)).toBe(true);
    expect(canRateFeature(rated, 'barcode_scan', T0 + 30 * DAY - 1)).toBe(false);
    expect(canRateFeature(rated, 'barcode_scan', T0 + 30 * DAY)).toBe(true);
  });
});
