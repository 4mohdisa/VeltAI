// Sign-out purge — one function that clears EVERY piece of client state: all
// zustand stores and persisted secure-store keys. Only unsent writes in the offline
// queue are kept, for the same account's next sign-in. The auth machine's purge
// effects call this; tests assert nothing else survives.
import { useFoodStore } from '@/lib/data/foodStore';
import { resetScans } from '@/lib/data/scan';
import { useGymStore } from '@/lib/data/gymStore';
import { useUserStore } from '@/lib/data/userStore';
import { useSettingsStore } from '@/lib/settings/store';
import { appleHealthProvider } from '@/lib/health/appleHealthProvider';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { useToastStore } from '@/components/display/toastStore';
import { useFeatureUse } from '@/lib/feedback/featureUse';
import { deleteItem, setHasCompletedOnboarding, STORAGE_KEYS } from '@/lib/storage/secureStore';
import { resetAnalytics } from '@/lib/analytics';
import { AI_CONSENT_KEY, __resetAiConsentCache } from '@/lib/ai/consent';
import { clearQueue, closeQueueSession } from '@/lib/offline/queue';
import { clearReminders } from '@/lib/notifications/device';
import { removePushToken } from '@/lib/notifications/pushToken';

// Persisted secure-store keys owned by the app (beyond the zustand-persist ones).
//
// analyticsEnabled is cleared here BECAUSE analytics is opt-in (2026-08-09).
// While it was opt-out, deliberately preserving the key was the safe direction:
// the only thing it could carry across a sign-out was a '0', and re-enabling
// collection silently would have broken "off means fully off". Opt-in inverts
// that — the key can now hold a '1', and carrying that to the next account on
// this device would collect from someone who was never asked. Clearing it means
// the next account re-answers the consolidated disclosure, exactly as it
// re-acknowledges AI processing.
const ONBOARDING_KEY = 'lume.onboarding';
const SECURE_KEYS = [
  ONBOARDING_KEY,
  'forkPromptDismissed',
  'labelPromptDismissed',
  AI_CONSENT_KEY,
  STORAGE_KEYS.analyticsEnabled,
  STORAGE_KEYS.notificationSettings,
  STORAGE_KEYS.notificationDayKey,
  STORAGE_KEYS.askForFeedback,
  STORAGE_KEYS.feedbackDontAskAgain,
];

type Purge = { keepOnboarding?: boolean; accountDeleted?: boolean };

/** Clear every store and persisted key. Never throws.
 *  keepOnboarding (an expired session, not a sign-out) leaves the in-progress
 *  onboarding answers and saved step, which exist only on this device.
 *  accountDeleted drops the unsent writes too: there is no account to send them to. */
export async function resetAllStores({ keepOnboarding = false, accountDeleted = false }: Purge = {}): Promise<void> {
  // Started first, while the session can still sign the request, and not
  // awaited: removing the push token never holds up the rest of sign-out.
  void removePushToken();

  // Before the stores: a poller writes its answer to the food store.
  resetScans();

  // Zustand stores — every one has a reset (asserted by test).
  useFoodStore.getState().reset();
  useGymStore.getState().reset();
  useUserStore.getState().resetProfile();
  useSettingsStore.getState().reset();
  appleHealthProvider.resetRequested(); // the Health switch goes off; what this account was asked goes with it
  if (!keepOnboarding) useOnboardingStore.getState().reset();
  useToastStore.getState().dismiss();
  useFeatureUse.getState().reset();

  // Offline queue (in-memory + persisted).
  await (accountDeleted ? clearQueue() : closeQueueSession()).catch(() => {});

  // Analytics buffer (in-memory + persisted) — unsent events must never be
  // attributed to the next account on this device.
  await resetAnalytics().catch(() => {});

  // This account's reminders must not fire for the next one on this device.
  await clearReminders().catch(() => {});

  // Persisted flags/keys.
  await setHasCompletedOnboarding(false).catch(() => {});
  for (const key of SECURE_KEYS) {
    if (keepOnboarding && key === ONBOARDING_KEY) continue;
    await deleteItem(key).catch(() => {});
  }
  __resetAiConsentCache(); // the next account re-acknowledges AI processing
}
