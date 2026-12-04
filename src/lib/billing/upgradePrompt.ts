// Paywall-on-402 — the client half of the server-side entitlement gate
// (backend/internal/entitlement). The SERVER decides; this only reacts, so a
// tampered client can skip the prompt but still cannot use the feature.
import { ApiError } from '@/lib/api';
import { showToast } from '@/components/display/toastStore';
import i18n from '@/lib/i18n';
import { queueSession } from '@/lib/offline/queue';
import { ownerGuard } from '@/lib/ownerGuard';
import { isBillingEnabled, presentPaywall } from './purchases';

// The 402 gate's refusal reasons (backend/internal/entitlement/state.go).
const REFUSAL_REASONS = ['trial_ended', 'expired', 'billing_failed', 'cancelled_ended', 'refunded', 'not_subscribed'];

/** The i18n key for a 402 refusal reason; undefined for an unknown or missing one. */
export function refusalKey(reason: string | undefined): string | undefined {
  return reason && REFUSAL_REASONS.includes(reason) ? `onboarding.paywall.refusal.${reason}` : undefined;
}

/** True when this error is the backend refusing a Pro feature. */
export function isUpgradeRequired(e: unknown): e is ApiError {
  return e instanceof ApiError && e.upgradeRequired;
}

// Two 402s at once (a scan and an AI query) would present the paywall twice. One guard
// for every caller, keyed by session: while one refusal is answered, another for the same
// session adds nothing, and the next account's refusal is never held up by this one's.
// Nothing follows the paywall here, so no answer can reach the next account.
export const onePaywallAtATime = ownerGuard(queueSession);

/**
 * Handle a caught error that may be an entitlement refusal: says why (the
 * server's own message for a reason this build does not know), presents the
 * RevenueCat paywall and returns true, or returns false when the error was
 * something else (so the caller can surface its own message).
 */
export async function handleUpgradeRequired(e: unknown): Promise<boolean> {
  if (!isUpgradeRequired(e)) return false;
  await onePaywallAtATime(queueSession(), async () => {
    const key = refusalKey(e.reason);
    showToast({ message: key ? i18n.t(key) : e.message, tone: 'info' });
    if (isBillingEnabled()) await presentPaywall();
  });
  return true;
}
