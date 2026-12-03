// E9 · Privacy
// Privacy policy + terms (the in-app documents — no account or network
// needed); product analytics opt-out; data export via the share sheet.
import { useCallback, useRef, useState, useSyncExternalStore } from 'react';
import { Share } from 'react-native';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/navigation/Screen';
import { SettingsList } from '@/components/display/SettingsList';
import { showToast } from '@/components/display/toastStore';
import { api } from '@/lib/api';
import { hasAiConsent, revokeAiConsent, WithdrawalNotSavedError } from '@/lib/ai/consent';
import { formatLongDate } from '@/lib/formatting';
import { navigate } from '@/lib/nav';
import { queueAccount, subscribe } from '@/lib/offline/queue';
import { useSettingsStore } from '@/lib/settings/store';
import { recordFeatureUse } from '@/lib/feedback/featureUse';

/** When the server recorded AI consent, or null if it has none or can't be read. */
async function readConsentedAt(): Promise<string | null> {
  try {
    return (await api.ai.getConsent()).consented_at;
  } catch {
    return null;
  }
}

/** The device's answer. A failed read keeps the withdraw control reachable rather than hiding it. */
const readAiConsent = () => hasAiConsent().catch(() => true);

export default function PrivacyScreen() {
  const { t } = useTranslation();
  const analyticsEnabled = useSettingsStore((s) => s.analyticsEnabled);
  const setAnalyticsEnabled = useSettingsStore((s) => s.setAnalyticsEnabled);
  const [exporting, setExporting] = useState(false);
  // `exporting` only updates on the next render, so a second tap in the same frame would export again.
  // Holds the account whose export is open, so another account signed in meanwhile can export.
  const exportOpenFor = useRef<string | null | undefined>(null);
  const [aiConsent, setAiConsent] = useState<boolean | null>(null);
  const [consentedAt, setConsentedAt] = useState<string | null>(null);
  const [revoking, setRevoking] = useState(false);

  const [isSignedOut, setIsSignedOut] = useState(false);
  const account = useSyncExternalStore(subscribe, queueAccount);
  const [askedAs, setAskedAs] = useState(account);
  if (askedAs !== account) {
    setAskedAs(account);
    setAiConsent(null);
    setConsentedAt(null);
    setRevoking(false);
    setExporting(false);
    setIsSignedOut(account === undefined);
  }

  // Read again on focus, so the switch is current after the consent screen, and when the
  // account changes. Nothing is read once signed out.
  useFocusEffect(
    useCallback(() => {
      if (isSignedOut) return;
      let active = true;
      // Read here so the React Compiler makes a new effect, and a new read, per account.
      const isCurrent = () => active && queueAccount() === account;
      void readAiConsent().then((ok) => {
        if (isCurrent()) setAiConsent(ok);
      });
      void readConsentedAt().then((at) => {
        if (isCurrent()) setConsentedAt(at);
      });
      return () => {
        active = false;
      };
    }, [account, isSignedOut]),
  );

  // 5.1.2(i): the disclosure copy has always pointed here for withdrawal —
  // pre-audit no such control existed anywhere in the app (audit 2026-08-06).
  const withdrawAiConsent = async () => {
    if (revoking) return;
    setRevoking(true);
    try {
      const isWithdrawn = await revokeAiConsent();
      if (!isWithdrawn) return;
      setAiConsent(false);
      setConsentedAt(null);
      showToast({ message: t('settings.privacyDetails.aiTurnedOff'), tone: 'success' });
    } catch (e) {
      const isNotSaved = e instanceof WithdrawalNotSavedError;
      showToast({ message: t(isNotSaved ? 'settings.privacyDetails.aiTurnOffNotSaved' : 'settings.privacyDetails.aiTurnOffFailed'), tone: 'error' });
      // Off for this run when the server withdrew and only the device record was not saved.
      const isStillGiven = await readAiConsent();
      if (queueAccount() === account) setAiConsent(isStillGiven);
    } finally {
      // Another account's own withdrawal may be running by now.
      if (queueAccount() === account) setRevoking(false);
    }
  };

  // GET /api/export → hand the JSON to the iOS share sheet (save to Files,
  // AirDrop, mail — the user chooses).
  // ponytail: shares the JSON as text — fine for personal data volumes; write
  // to a temp file via expo-file-system if exports ever get huge.
  const exportData = async () => {
    if (exportOpenFor.current === account) return;
    exportOpenFor.current = account;
    setExporting(true);
    try {
      const data = await api.profile.export();
      // A's data never opens in a share sheet once another account (or no one) is signed in.
      if (queueAccount() !== account) return;
      const { action } = await Share.share({ message: JSON.stringify(data, null, 2) }, { subject: t('settings.privacyDetails.exportSubject') });
      if (action === Share.sharedAction) recordFeatureUse('export');
    } catch {
      if (queueAccount() === account) showToast({ message: t('settings.exportError'), tone: 'error' });
    } finally {
      if (exportOpenFor.current === account) exportOpenFor.current = null;
      if (queueAccount() === account) setExporting(false);
    }
  };

  return (
    <Screen variant="floating" eyebrow={t('settings.privacyEyebrow')} title={t('settings.privacy')} showBack contentStyle={{ gap: 22 }}>
      <SettingsList
        rows={[
          { icon: 'document-text-outline', label: t('settings.privacyDetails.privacyPolicy'), onPress: () => router.push('/legal/privacy' as Href) },
          { icon: 'reader-outline', label: t('settings.privacyDetails.termsOfUse'), onPress: () => router.push('/legal/terms' as Href) },
        ]}
      />
      <SettingsList
        title={t('settings.analyticsTitle')}
        footer={t('settings.analyticsFooter')}
        rows={[
          {
            icon: 'pulse-outline',
            label: t('settings.analyticsLabel'),
            accessibilityHint: t('settings.analyticsHint'),
            kind: 'toggle',
            switchValue: analyticsEnabled,
            onToggle: setAnalyticsEnabled,
          },
        ]}
      />
      <SettingsList
        title={t('settings.privacyDetails.aiTitle')}
        footer={t('settings.privacyDetails.aiFooter')}
        rows={[
          {
            icon: 'sparkles-outline',
            label: t('settings.privacyDetails.aiAllow'),
            kind: 'toggle',
            switchValue: aiConsent === true,
            value: revoking
              ? t('settings.privacyDetails.aiTurningOff')
              : aiConsent && consentedAt
                ? t('settings.privacyDetails.aiConsentedOn', { date: formatLongDate(new Date(consentedAt)) })
                : undefined,
            // On opens the consent screen; off withdraws on the server first.
            onToggle: (on) => (on ? navigate('/ai-consent') : void withdrawAiConsent()),
          },
        ]}
      />
      <SettingsList
        title={t('settings.privacyDetails.dataTitle')}
        footer={t('settings.dataFooter')}
        rows={[
          {
            icon: 'download-outline',
            label: exporting ? t('settings.exportPreparing') : t('settings.exportTitle'),
            accessibilityHint: t('settings.exportHint'),
            onPress: () => void exportData(),
          },
        ]}
      />
    </Screen>
  );
}
