// Paywall-on-402 — the client half of the server-side entitlement gate
// (backend/internal/entitlement). The SERVER decides; this only reacts, so a
// tampered client can skip the prompt but still cannot use the feature.
import { ApiError } from '@/lib/api';
import { showToast } from '@/components/display/toastStore';
import i18n from '@/lib/i18n';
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

/**
 * Handle a caught error that may be an entitlement refusal: says why (the
 * server's own message for a reason this build does not know), presents the
 * RevenueCat paywall and returns true, or returns false when the error was
 * something else (so the caller can surface its own message).
 */
export async function handleUpgradeRequired(e: unknown): Promise<boolean> {
  if (!isUpgradeRequired(e)) return false;
  const key = refusalKey(e.reason);
  showToast({ message: key ? i18n.t(key) : e.message, tone: 'info' });
  if (isBillingEnabled()) await presentPaywall();
  return true;
}
