// E1 · Profile — one screen: identity, the streak, and the whole settings list.
//
// Architecture item 6 (DECISIONS.md "Design-file UI pass"): the design's Profile
// IS the settings list — the user's name as the eyebrow over a "Settings" title,
// then the grouped rows. We used to split that across two routes; `profile/
// settings.tsx` is now merged in here and deleted, so nothing pushes
// /profile/settings any more.
//
// Chrome is hand-rolled rather than `Screen variant="floating"` — this file
// carried the treatment by hand from when it was a tab screen, and item 1 moved
// it onto the root stack unchanged. Same three parts as the scaffold: grey page,
// blurred header strip, floating glass back button. Streak-only (no XP, no
// ranks, no points).
import { useRef, useState, useSyncExternalStore } from 'react';
import { Alert, Share, View, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { Href } from 'expo-router';

import { Avatar } from '@/components/display/Avatar';
import { Card } from '@/components/display/Card';
import { CardHeaderRow } from '@/components/display/CardHeaderRow';
import { SettingsList } from '@/components/display/SettingsList';
import { NotificationSettingsList } from '@/components/domain/NotificationSettingsList';
import { Stat } from '@/components/display/Stat';
import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { Skeleton } from '@/components/display/LoadingSkeleton';
import { Text } from '@/components/primitives/Text';
import { FloatingHeader } from '@/components/navigation/FloatingHeader';
import { GlassBackButton } from '@/components/navigation/GlassButtons';
import { StreakCounter } from '@/components/domain/StreakCounter';
import { showToast } from '@/components/display/toastStore';
import { api } from '@/lib/api';
import { hasProEntitlement, isBillingEnabled, restorePurchases } from '@/lib/billing/purchases';
import { useAppState } from '@/lib/auth/appState';
import { isDevBuild } from '@/lib/env';
import { usePushOnce } from '@/lib/nav';
import { queueAccount, queueSession, subscribe } from '@/lib/offline/queue';
import { accent, categoryAccent, color, layout, radius, space, surface } from '@/lib/design/tokens';
import { useUserProfile, useGym } from '@/lib/data';
import { recordFeatureUse } from '@/lib/feedback/featureUse';

// Restore Purchases (Apple requires this for any app with IAP). Result via toast.
// Guards against a double tap: the row has no busy state, so without this a
// second tap fires a second StoreKit restore whose result races the first and
// can leave the user reading "Subscription restored" followed by "No purchases
// to restore" for the same account. Keyed by session, so a restore still waiting on
// StoreKit for one account never blocks the next account's restore.
let restoringIn: number | null = null;

async function restore(t: TFunction): Promise<void> {
  if (restoringIn === queueSession()) return;
  if (!isBillingEnabled()) {
    showToast({
      message: isDevBuild()
        ? t('profile.billingNotConfigured')
        : t('profile.purchasesUnavailable'),
      tone: 'info',
    });
    return;
  }
  // A restore answered after a sign-out or account change tells the next account nothing.
  const startedIn = queueSession();
  restoringIn = startedIn;
  try {
    const info = await restorePurchases();
    if (queueSession() !== startedIn) return;
    showToast({
      message: hasProEntitlement(info) ? t('profile.subscriptionRestored') : t('profile.noPurchasesToRestore'),
      tone: hasProEntitlement(info) ? 'success' : 'info',
    });
  } catch {
    if (queueSession() === startedIn) showToast({ message: t('profile.storeUnreachable'), tone: 'error' });
  } finally {
    if (restoringIn === startedIn) restoringIn = null;
  }
}

export default function ProfileScreen() {
  const { t } = useTranslation();
  const { pushOnce } = usePushOnce();
  const profile = useUserProfile();
  const insets = useSafeAreaInsets();
  const { dispatch } = useAppState();
  const {
    data: { streak },
    isLoading: gymLoading,
    error: gymError,
    refetch: refetchGym,
  } = useGym();
  const [exporting, setExporting] = useState(false);
  // `exporting` only updates on the next render, so a second tap in the same frame would export again.
  // Holds the account whose export is open, so another account signed in meanwhile can export.
  const exportOpenFor = useRef<string | null | undefined>(null);
  const account = useSyncExternalStore(subscribe, queueAccount);
  const [askedAs, setAskedAs] = useState(account);
  if (askedAs !== account) {
    setAskedAs(account);
    setExporting(false);
  }

  // GET /api/export → the iOS share sheet (save to Files, AirDrop, mail). Free
  // for every user: access to your own data is never plan-gated.
  const exportData = async () => {
    if (exportOpenFor.current === account) return;
    exportOpenFor.current = account;
    setExporting(true);
    try {
      const data = await api.profile.export();
      // A's data never opens in a share sheet once another account (or no one) is signed in.
      if (queueAccount() !== account) return;
      const { action } = await Share.share({ message: JSON.stringify(data, null, 2) }, { subject: t('settings.exportTitle') });
      if (action === Share.sharedAction) recordFeatureUse('export');
    } catch {
      if (queueAccount() === account) showToast({ message: t('settings.exportError'), tone: 'error' });
    } finally {
      if (exportOpenFor.current === account) exportOpenFor.current = null;
      if (queueAccount() === account) setExporting(false);
    }
  };

  // SIGN_OUT → machine purges every store (unsent writes wait), ends the Clerk
  // session (signOutSeam), RevenueCat identity resets via the bridge.
  const confirmSignOut = () => {
    Alert.alert(t('profile.signOutTitle'), t('profile.signOutMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('profile.signOut'), style: 'destructive', onPress: () => dispatch({ type: 'SIGN_OUT' }) },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: surface.backgroundAlt }}>
      <ScrollView
        contentContainerStyle={{
          // Clear the floating back button's full height, or it draws across the
          // large title and clips the eyebrow.
          paddingTop: insets.top + layout.tapTarget + space.md,
          paddingHorizontal: space.lg,
          gap: 26,
          paddingBottom: space['4xl'] + insets.bottom,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* The streak read failed, so the card below is showing whatever the
            device already had. Label it rather than let it pass as current. */}
        {gymError ? <LoadFailedNotice message={t('profile.loadFailed')} onRetry={refetchGym} /> : null}

        {/* Title block — the name only appears here; the avatar below carries no
            second copy of it. Before hydration there is no name, and a
            placeholder would be a fabricated one, so the eyebrow is omitted. */}
        <View style={{ gap: 2, paddingHorizontal: space.xs }}>
          {profile.name ? (
            <Text variant="label" color={color.secondaryLabel} style={{ textTransform: 'uppercase', letterSpacing: 1.1 }}>
              {profile.name}
            </Text>
          ) : null}
          <Text variant="title1" color={color.label} accessibilityRole="header" style={{ letterSpacing: -0.6 }}>
            {t('settings.title')}
          </Text>
        </View>

        <View style={{ alignItems: 'center', paddingBottom: space.sm }}>
          <Avatar name={profile.name} size={84} />
        </View>

        {/* Until the streak read settles the store holds zeros, not the user's
            numbers, so both streak cards wait behind skeletons. */}
        {gymLoading ? (
          <>
            <Skeleton height={140} rounded={radius.xl} />
            <Skeleton height={88} rounded={radius.xl} />
          </>
        ) : (
          <>
            {/* Streak centrepiece */}
            <Card variant="elevated">
              <View style={{ gap: space.lg }}>
                <CardHeaderRow title={t('profile.streak')} icon="flame" tint={categoryAccent.streak} />
                <StreakCounter days={streak.current} />
              </View>
            </Card>

            {/* Streak stats */}
            <Card variant="elevated">
              <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
                <Stat value={streak.longest} label={t('profile.longest')} size="medium" align="center" />
                <Stat value={streak.totalGymDays} label={t('profile.totalDays')} size="medium" align="center" />
                <Stat value={streak.freezesAvailable} label={t('profile.freezes')} size="medium" align="center" />
              </View>
            </Card>
          </>
        )}

        <SettingsList
          title={t('settings.groupAccount')}
          rows={[
            { icon: 'person-outline', label: t('settings.account'), onPress: () => pushOnce('/profile/account') },
            { icon: 'card-outline', tint: accent.purple, label: t('settings.subscription'), onPress: () => pushOnce('/profile/subscription') },
            { icon: 'heart-outline', label: t('subscription.leaving.settingsRow'), onPress: () => pushOnce('/profile/leaving' as Href) },
            { icon: 'refresh-outline', label: t('profile.restorePurchases'), onPress: () => void restore(t) },
            { icon: 'flag-outline', tint: categoryAccent.calories, label: t('settings.goals'), onPress: () => pushOnce('/profile/goals') },
            { icon: 'options-outline', tint: categoryAccent.positive, label: t('settings.scanAccuracy'), onPress: () => pushOnce('/profile/scan-calibration' as Href) },
            { icon: 'sparkles-outline', tint: categoryAccent.ai, label: t('profile.aiInsights'), onPress: () => pushOnce('/insights' as Href) },
          ]}
        />
        <SettingsList
          title={t('settings.groupApp')}
          rows={[
            { icon: 'options-outline', label: t('settings.preferences'), onPress: () => pushOnce('/profile/preferences') },
            { icon: 'link-outline', tint: accent.turquoise, label: t('profile.connectedApps'), onPress: () => pushOnce('/profile/integrations' as Href) },
          ]}
        />
        <NotificationSettingsList />
        <SettingsList
          title={t('settings.groupAbout')}
          rows={[
            { icon: 'shield-checkmark-outline', label: t('settings.privacy'), onPress: () => pushOnce('/profile/privacy') },
            {
              icon: 'download-outline',
              label: exporting ? t('settings.exportPreparing') : t('settings.exportTitle'),
              accessibilityHint: t('settings.exportHint'),
              onPress: () => void exportData(),
            },
            {
              icon: 'chatbox-ellipses-outline',
              label: t('profile.helpAndFeedback'),
              accessibilityHint: t('profile.helpAndFeedbackHint'),
              onPress: () => pushOnce('/profile/feedback' as Href),
            },
            { icon: 'document-text-outline', label: t('profile.termsOfService'), onPress: () => pushOnce('/legal/terms' as Href) },
            { icon: 'lock-closed-outline', label: t('profile.privacyPolicy'), onPress: () => pushOnce('/legal/privacy' as Href) },
            { icon: 'help-circle-outline', label: t('settings.support'), onPress: () => pushOnce('/profile/support') },
            { icon: 'information-circle-outline', label: t('settings.about'), onPress: () => pushOnce('/profile/about') },
          ]}
        />
        <SettingsList
          rows={[
            { icon: 'log-out-outline', label: t('profile.signOut'), onPress: confirmSignOut },
            {
              icon: 'trash-outline',
              label: t('profile.deleteAccount'),
              destructive: true,
              onPress: () => pushOnce('/profile/delete-account'),
            },
          ]}
        />
      </ScrollView>
      <FloatingHeader height={insets.top + space.xl} />
      {/* Item 1 pushed this screen onto the root stack; a swipe was left as its
          only way back. The design's Profile chrome is exactly this one control. */}
      <View style={{ position: 'absolute', top: insets.top + space.xs, left: space.lg }}>
        <GlassBackButton />
      </View>
    </View>
  );
}
