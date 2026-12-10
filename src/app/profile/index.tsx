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
import { Alert, View, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { Href } from 'expo-router';

import { Avatar } from '@/components/display/Avatar';
import { Card } from '@/components/display/Card';
import { CardHeaderRow, GLYPH_SIZE } from '@/components/display/CardHeaderRow';
import { FlameGlyph } from '@/components/display/FlameGlyph';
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
import { hasProEntitlement, isBillingEnabled, restorePurchases } from '@/lib/billing/purchases';
import { oneRestoreAtATime } from '@/lib/billing/restoreGuard';
import { useAppState } from '@/lib/auth/appState';
import { isDevBuild } from '@/lib/env';
import { usePushOnce } from '@/lib/nav';
import { useExportShare } from '@/lib/exportShare';
import { useOpenLegalPage } from '@/lib/legal';
import { queueAccount, queueSession, subscribe } from '@/lib/offline/queue';
import { accent, categoryAccent, color, layout, radius, space, surface } from '@/lib/design/tokens';
import { useUserProfile, useGym } from '@/lib/data';
import { isAppleHealthAvailable, setAppleHealth } from '@/lib/health';
import { useSettingsStore } from '@/lib/settings/store';

// Restore Purchases (Apple requires this for any app with IAP). Result via toast. The row
// has no busy state; oneRestoreAtATime refuses a second restore while one runs.
async function restore(t: TFunction): Promise<void> {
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
  await oneRestoreAtATime(queueSession(), async (isCurrent) => {
    try {
      const info = await restorePurchases();
      if (!isCurrent()) return;
      showToast({
        message: hasProEntitlement(info) ? t('profile.subscriptionRestored') : t('profile.noPurchasesToRestore'),
        tone: hasProEntitlement(info) ? 'success' : 'info',
      });
    } catch {
      if (isCurrent()) showToast({ message: t('profile.storeUnreachable'), tone: 'error' });
    }
  });
}

// Another account starts the screen again: what the last account's reads settled is not this one's.
export default function ProfileScreen() {
  const account = useSyncExternalStore(subscribe, queueAccount);
  return <Profile key={account ?? ''} />;
}

function Profile() {
  const { t } = useTranslation();
  const openLegalPage = useOpenLegalPage();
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
  // A read again over stats a read already settled keeps them on screen.
  const [gymSettled, setGymSettled] = useState(false);
  if (!gymSettled && !gymLoading) setGymSettled(true);
  // Until a read on this screen lands, the store's zeros are not the user's streak: show a dash.
  const [gymRead, setGymRead] = useState(false);
  if (!gymRead && !gymLoading && !gymError) setGymRead(true);
  const { exporting, exportData } = useExportShare();
  const appleHealthEnabled = useSettingsStore((s) => s.appleHealthEnabled);

  // SIGN_OUT → machine purges every store (unsent writes wait), ends the Clerk
  // session (signOutSeam), RevenueCat identity resets via the bridge.
  // One confirm at a time: a second tap while one is open would raise another, left
  // over the sign-in screen once the first has signed the user out.
  const confirmingSignOut = useRef(false);
  const confirmSignOut = () => {
    if (confirmingSignOut.current) return;
    confirmingSignOut.current = true;
    const answered = () => {
      confirmingSignOut.current = false;
    };
    Alert.alert(
      t('profile.signOutTitle'),
      t('profile.signOutMessage'),
      [
        { text: t('common.cancel'), style: 'cancel', onPress: answered },
        {
          text: t('profile.signOut'),
          style: 'destructive',
          onPress: () => {
            answered();
            dispatch({ type: 'SIGN_OUT' });
          },
        },
      ],
      { onDismiss: answered },
    );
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
            device already had. Label it rather than let it pass as current.
            Try again says it is reading: a spinner stands in for it until the read settles. */}
        {gymError ? (
          <LoadFailedNotice
            busy={gymLoading}
            message={t(gymLoading ? 'dashboard.streakLoading' : 'profile.loadFailed')}
            onRetry={refetchGym}
          />
        ) : null}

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
        {gymLoading && !gymSettled ? (
          <>
            <Skeleton height={140} rounded={radius.xl} />
            <Skeleton height={88} rounded={radius.xl} />
          </>
        ) : (
          <>
            {/* Streak centrepiece */}
            <Card variant="elevated">
              <View style={{ gap: space.lg }}>
                <CardHeaderRow
                  title={t('profile.streak')}
                  glyph={<FlameGlyph size={GLYPH_SIZE} active tint={categoryAccent.streak} />}
                />
                <StreakCounter days={gymRead ? streak.current : null} />
              </View>
            </Card>

            {/* Streak stats */}
            <Card variant="elevated">
              <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
                <Stat value={gymRead ? streak.longest : '—'} label={t('profile.longest')} size="medium" align="center" />
                <Stat value={gymRead ? streak.totalGymDays : '—'} label={t('profile.totalDays')} size="medium" align="center" />
                <Stat value={gymRead ? streak.freezesAvailable : '—'} label={t('profile.freezes')} size="medium" align="center" />
              </View>
            </Card>
          </>
        )}

        <SettingsList
          title={t('settings.groupAccount')}
          rows={[
            { icon: 'person-outline', label: t('settings.account'), onPress: () => pushOnce('/profile/account') },
            { icon: 'card-outline', tint: accent.purple, label: t('settings.subscription'), onPress: () => pushOnce('/profile/subscription') },
            { icon: 'calendar-outline', label: t('subscription.leaving.settingsRow'), onPress: () => pushOnce('/profile/leaving' as Href) },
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
            // Only in a build that can read Apple Health; without the native module the switch would do nothing.
            ...(isAppleHealthAvailable()
              ? [
                  {
                    icon: 'link-outline',
                    label: t('settings.appleHealth'),
                    accessibilityHint: t('settings.appleHealthHint'),
                    kind: 'toggle' as const,
                    switchValue: appleHealthEnabled,
                    onToggle: (on: boolean) =>
                      void setAppleHealth(on).catch(() =>
                        showToast({ message: t('profile.integrations.connectFailed', { name: t('settings.appleHealth') }), tone: 'error' }),
                      ),
                  },
                ]
              : []),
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
            { icon: 'document-text-outline', label: t('profile.termsOfService'), onPress: () => void openLegalPage('terms') },
            { icon: 'lock-closed-outline', label: t('profile.privacyPolicy'), onPress: () => void openLegalPage('privacy') },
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
