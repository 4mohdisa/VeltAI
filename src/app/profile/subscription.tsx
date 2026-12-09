// E4 · Subscription
// Truthful status only: what the billing seam actually reports. Entitled →
// Active + manage/restore; not entitled → See plans + restore; billing-disabled
// dev build → an honest "not configured" note. No fabricated dates or prices —
// pricing lives on the RevenueCat paywall and in App Store subscription
// management, both reachable from here. An expired plan says what ended and
// what stays; Apple's page cannot restart it, so its one Resubscribe opens the
// app's paywall. A cancelled plan still running opens the win back screen. A
// failed read of the server's record says so and offers to read again.
import type { Href } from 'expo-router';
import { View } from 'react-native';

import { Screen } from '@/components/navigation/Screen';
import { BILLING_ISSUE, BillingProblemBanner } from '@/components/display/BillingProblemBanner';
import { Card } from '@/components/display/Card';
import { Badge } from '@/components/display/Badge';
import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { Button } from '@/components/forms/Button';
import { Text } from '@/components/primitives/Text';
import { showToast } from '@/components/display/toastStore';
import { color, space } from '@/lib/design/tokens';
import { useEntitlement } from '@/lib/billing/entitlement';
import { isManageSubscriptionAvailable, openManageSubscription } from '@/lib/billing/subscriptionLinks';
import { hasProEntitlement, isBillingEnabled, presentPaywall, restorePurchases } from '@/lib/billing/purchases';
import { oneRestoreAtATime } from '@/lib/billing/restoreGuard';
import { onePaywallAtATime } from '@/lib/billing/upgradePrompt';
import { useServerEntitlementRead } from '@/lib/data';
import { paywallHref, usePushOnce } from '@/lib/nav';
import { isDevBuild } from '@/lib/env';
import { queueSession } from '@/lib/offline/queue';
import { ownerGuard } from '@/lib/ownerGuard';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

/** subscriptions.status and the 402 reason for an ended plan (backend/internal/entitlement/state.go). */
export const EXPIRED = 'expired';
/** subscriptions.status for a cancelled plan that still runs to its period end. */
export const CANCELLED = 'cancelled';

export default function SubscriptionScreen() {
  const { isEntitled, loading, refresh } = useEntitlement();
  // The server's own record (kept current by the RevenueCat webhook) wins when
  // it has one — a refund or chargeback the on-device SDK cache hasn't heard
  // about yet still shows correctly. No server row yet → RevenueCat's own read.
  const { entitlement: serverEntitlement, error: serverReadFailed, refetch: refetchServer } = useServerEntitlementRead();
  const effectiveEntitled = serverEntitlement ? serverEntitlement.isActive : isEntitled;
  // The server's answer stands on its own; only without one does the store's
  // read decide, so nothing is claimed or offered until it lands.
  const checking = loading && !serverEntitlement;
  // A cancelled plan past its period end has ended, whether or not the store's
  // EXPIRATION event has arrived yet.
  const cancelled = serverEntitlement?.status === CANCELLED;
  const expired = serverEntitlement?.status === EXPIRED || (cancelled && !effectiveEntitled);
  // The billing problem banner carries Manage subscription while payment is
  // failing, so the footer drops its copy rather than offer Apple's page twice.
  const showFooterManage = isManageSubscriptionAvailable() && serverEntitlement?.status !== BILLING_ISSUE;
  const billing = isBillingEnabled();

  const { t } = useTranslation();
  const { pushOnce } = usePushOnce();
  const [restoring, setRestoring] = useState(false);
  const [managing, setManaging] = useState(false);
  // The busy state only updates on the next render, so a second tap in the same frame
  // would open the page again. Keyed by session, so a run answered after
  // a sign-out or account change says nothing to the next account. Restore shares
  // oneRestoreAtATime with Profile.
  const [onceForManage] = useState(() => ownerGuard(queueSession));

  // The server's record decides what shows when it has one, so it is read with the store's:
  // a purchase or restore read from the store alone left an ended plan on screen as ended.
  const readAgain = () => {
    refetchServer();
    refresh();
  };

  const manage = () =>
    onceForManage(queueSession(), async (isCurrent) => {
      setManaging(true);
      const opened = await openManageSubscription();
      if (!opened && isCurrent()) showToast({ message: t('profile.manageSubscriptionFailed'), tone: 'error' });
      setManaging(false);
    });

  const restore = async () => {
    if (!billing) {
      showToast({
        message: isDevBuild() ? t('profile.billingNotConfigured') : t('profile.purchasesUnavailable'),
        tone: 'info',
      });
      return;
    }
    await oneRestoreAtATime(queueSession(), async (isCurrent) => {
      setRestoring(true);
      try {
        const info = await restorePurchases();
        if (!isCurrent()) return;
        showToast({
          message: hasProEntitlement(info) ? t('profile.subscriptionRestored') : t('profile.noPurchasesToRestore'),
          tone: hasProEntitlement(info) ? 'success' : 'info',
        });
        readAgain();
      } catch {
        if (isCurrent()) showToast({ message: t('profile.storeUnreachable'), tone: 'error' });
      } finally {
        setRestoring(false);
      }
    });
  };

  const seePlans = async () => {
    if (!billing) {
      // In a distributable build this is a packaging fault, not dev mode —
      // the app should not have started (see requiredEnv), so say something
      // true rather than "(dev)".
      showToast({
        message: isDevBuild() ? t('profile.billingNotConfigured') : t('profile.purchasesUnavailable'),
        tone: 'info',
      });
      return;
    }
    // Every outcome answered — 'unavailable' (UI module missing, or no
    // offering/paywall configured) previously did nothing at all, so the
    // button looked broken (audit 2026-08-09). The shared onePaywallAtATime refuses a
    // same-frame second tap, and a tap while a 402 paywall is already open.
    await onePaywallAtATime(queueSession(), async (isCurrent) => {
      const outcome = await presentPaywall();
      if (!isCurrent()) return;
      switch (outcome) {
        case 'purchased':
        case 'restored':
          showToast({ message: t('subscription.welcomePro'), tone: 'success' });
          readAgain();
          break;
        case 'unavailable':
          showToast({ message: t('subscription.plansUnavailable'), tone: 'error' });
          break;
        case 'error':
          showToast({ message: t('profile.storeUnreachable'), tone: 'error' });
          break;
        case 'cancelled':
          break; // dismissing the sheet is a choice
      }
    });
  };

  return (
    <Screen
      variant="floating"
      eyebrow={t('subscription.eyebrow')}
      title={t('settings.subscription')}
      showBack contentStyle={{ gap: space.xl }}
      footer={
        <View style={{ gap: space.sm }}>
          {expired || cancelled ? (
            <Button
              title={t('subscription.expired.resubscribe')}
              onPress={() => pushOnce((expired ? paywallHref() : '/profile/winback') as Href)}
            />
          ) : null}
          {expired || checking ? null : effectiveEntitled ? (
            showFooterManage ? (
              <Button
                title={t('subscription.manage')}
                variant="secondary"
                loading={managing}
                onPress={() => void manage()}
              />
            ) : null
          ) : (
            <Button title={t('subscription.seePlans')} onPress={() => void seePlans()} />
          )}
          <Button title={t('profile.restorePurchases')} variant="tertiary" loading={restoring} onPress={() => void restore()} />
        </View>
      }
    >
      {/* Payment problem (store grace period) — renders null for every other state. */}
      <BillingProblemBanner />

      {/* What shows below is then the store's read or the last record the app held. */}
      {serverReadFailed ? (
        <LoadFailedNotice message={t('subscription.billingProblem.tryAgainFailed')} onRetry={readAgain} />
      ) : null}

      {/* Price, payment method, usage bars and billing history are in the design
          but not in the billing seam — see UI_PASS_GAPS.md. The card shows only
          what RevenueCat and the server's own record actually report. */}
      <Card variant="elevated">
        <View style={{ gap: space.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.md }}>
            <Text variant="title3" color={color.label}>
              Lume Pro
            </Text>
            <Badge
              label={
                checking
                  ? t('subscription.checking')
                  : expired
                    ? t('subscription.expired.badge')
                    : effectiveEntitled
                      ? t('subscription.active')
                      : t('subscription.notSubscribed')
              }
              icon={checking ? undefined : effectiveEntitled ? 'checkmark-circle' : 'close-circle'}
            />
          </View>
          {checking ? null : (
            <Text variant="body" color={color.secondaryLabel}>
              {expired
                ? t('subscription.expired.body')
                : effectiveEntitled
                  ? t('subscription.activeBody')
                  : t('subscription.inactiveBody')}
            </Text>
          )}
        </View>
      </Card>

      {!billing ? (
        <Text variant="footnote" color={color.secondaryLabel}>
          {/* "development mode" is dev-only copy: in a release build a missing
              RevenueCat key is a packaging mistake, not a mode, and App Review
              would be reading it. */}
          {isDevBuild() ? t('subscription.notConfiguredDev') : t('subscription.unavailable')}
        </Text>
      ) : (
        <Text variant="footnote" color={color.secondaryLabel}>
          {t('subscription.autoRenew')}
        </Text>
      )}
    </Screen>
  );
}
