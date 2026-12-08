// Row 14a · Keeps the feedback prompt state in secure storage, so the throttle
// rules survive a relaunch. A missing or unreadable record reads as the initial
// state, and one that could not be read is not written over; no call throws.
import { readItem, setItem, STORAGE_KEYS } from '@/lib/storage/secureStore';
import { isFeatureKey } from './features';
import { clampToNow, INITIAL_FEEDBACK_PROMPT_STATE, type FeedbackPromptState } from './throttle';

function isPromptState(value: unknown): value is FeedbackPromptState {
  const v = value as FeedbackPromptState | null;
  return (
    typeof v === 'object' &&
    v !== null &&
    typeof v.sessionCount === 'number' &&
    (v.lastPromptAt === null || typeof v.lastPromptAt === 'number') &&
    typeof v.lastPromptByFeature === 'object' &&
    v.lastPromptByFeature !== null
  );
}

// The last read failed, so the saved record is not known.
let unread = false;

export async function loadFeedbackPromptState(): Promise<FeedbackPromptState> {
  try {
    unread = true;
    const raw = await readItem(STORAGE_KEYS.feedbackPrompt);
    unread = false;
    const parsed: unknown = JSON.parse(raw ?? 'null');
    if (!isPromptState(parsed)) return INITIAL_FEEDBACK_PROMPT_STATE;
    // A key from an older or newer build is dropped, so only known fields are kept and
    // only known features are throttled; a dropped key is not written back.
    return {
      sessionCount: parsed.sessionCount,
      lastPromptAt: parsed.lastPromptAt,
      lastPromptByFeature: Object.fromEntries(
        Object.entries(parsed.lastPromptByFeature).filter(([k, v]) => isFeatureKey(k) && typeof v === 'number'),
      ),
    };
  } catch {
    return INITIAL_FEEDBACK_PROMPT_STATE;
  }
}

/** False when the write did not land; never throws. */
export async function saveFeedbackPromptState(state: FeedbackPromptState): Promise<boolean> {
  return !unread && setItem(STORAGE_KEYS.feedbackPrompt, JSON.stringify(state));
}

/** Counts one app launch: call once at start-up. Saves any prompt time later than now as now,
 *  so a backwards clock change stops blocking after one cooldown. Returns the new state, saved or not. */
export async function recordLaunch(): Promise<FeedbackPromptState> {
  const state = clampToNow(await loadFeedbackPromptState(), Date.now());
  const next = { ...state, sessionCount: state.sessionCount + 1 };
  await saveFeedbackPromptState(next);
  return next;
}
