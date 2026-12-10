// E9 · Privacy
// Privacy policy + terms (the in-app documents — no account or network
// needed); product analytics opt-out; data export via the share sheet.
import { useCallback, useState, useSyncExternalStore } from 'react';
import { useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/navigation/Screen';
import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { SettingsList } from '@/components/display/SettingsList';
import { showToast } from '@/components/display/toastStore';
import { api } from '@/lib/api';
import { hasAiConsent, revokeAiConsent, WithdrawalNotSavedError } from '@/lib/ai/consent';
import { formatLongDate } from '@/lib/formatting';
import { useExportShare } from '@/lib/exportShare';
import { useOpenLegalPage } from '@/lib/legal';
import { usePushOnce } from '@/lib/nav';
import { queueAccount, subscribe } from '@/lib/offline/queue';
import { ownerGuard } from '@/lib/ownerGuard';
import { useSettingsStore } from '@/lib/settings/store';

/** When the server recorded AI consent, or null if it has none or can't be read. */
async function readConsentedAt(): Promise<string | null> {
  try {
    return (await api.ai.getConsent()).consented_at;
  } catch {
    return null;
  }
}

/** The device's answer. A failed read keeps the withdraw control reachable rather than hiding it,
 *  and says it failed. */
const readAiConsent = () =>
  hasAiConsent().then(
    (given) => ({ given, failed: false }),
    () => ({ given: true, failed: true }),
  );

export default function PrivacyScreen() {
  const { t } = useTranslation();
  const openLegalPage = useOpenLegalPage();
  const analyticsEnabled = useSettingsStore((s) => s.analyticsEnabled);
  const setAnalyticsEnabled = useSettingsStore((s) => s.setAnalyticsEnabled);
  const { exporting, exportData } = useExportShare();
  const { pushOnce } = usePushOnce();
  const [aiConsent, setAiConsent] = useState<boolean | null>(null);
  const [consentedAt, setConsentedAt] = useState<string | null>(null);
  const [revoking, setRevoking] = useState(false);
  const [consentFailed, setConsentFailed] = useState(false);
  // `revoking` shows on the next render only, so a second flip of the switch before it would
  // withdraw again, or open the consent screen over a withdrawal. Keyed by account, so
  // another account signed in meanwhile can use its own switch.
  const [oneFlipPerAccount] = useState(() => ownerGuard(queueAccount));

  const [isSignedOut, setIsSignedOut] = useState(false);
  const account = useSyncExternalStore(subscribe, queueAccount);
  const [askedAs, setAskedAs] = useState(account);
  if (askedAs !== account) {
    setAskedAs(account);
    setAiConsent(null);
    setConsentedAt(null);
    setRevoking(false);
    setConsentFailed(false);
    setIsSignedOut(account === undefined);
  }

  // Read again on focus, so the switch is current after the consent screen, when the
  // account changes, and on Retry. Nothing is read once signed out.
  const readConsent = useCallback(() => {
    if (isSignedOut) return;
    let active = true;
    // Read here so the React Compiler makes a new effect, and a new read, per account.
    const isCurrent = () => active && queueAccount() === account;
    void readAiConsent().then(({ given, failed }) => {
      if (!isCurrent()) return;
      setAiConsent(given);
      setConsentFailed(failed);
    });
    void readConsentedAt().then((at) => {
      if (isCurrent()) setConsentedAt(at);
    });
    return () => {
      active = false;
    };
  }, [account, isSignedOut]);
  useFocusEffect(readConsent);

  // Try again says it is reading: the notice leaves and the switch waits, as on the first read.
  const retryConsent = () => {
    setConsentFailed(false);
    setAiConsent(null);
    readConsent();
  };

  // 5.1.2(i): the disclosure copy has always pointed here for withdrawal —
  // pre-audit no such control existed anywhere in the app (audit 2026-08-06).
  const withdrawAiConsent = async () => {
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
      const { given } = await readAiConsent();
      if (queueAccount() === account) setAiConsent(given);
    } finally {
      // Another account's own withdrawal may be running by now.
      if (queueAccount() === account) setRevoking(false);
    }
  };

  return (
    <Screen variant="floating" eyebrow={t('settings.privacyEyebrow')} title={t('settings.privacy')} showBack contentStyle={{ gap: 22 }}>
      <SettingsList
        rows={[
          { icon: 'document-text-outline', label: t('settings.privacyDetails.privacyPolicy'), onPress: () => void openLegalPage('privacy') },
          { icon: 'reader-outline', label: t('settings.privacyDetails.termsOfUse'), onPress: () => void openLegalPage('terms') },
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
      {consentFailed ? (
        <LoadFailedNotice message={t('settings.privacyDetails.aiLoadFailed')} onRetry={retryConsent} />
      ) : null}
      <SettingsList
        title={t('settings.privacyDetails.aiTitle')}
        footer={t('settings.privacyDetails.aiFooter')}
        rows={[
          {
            icon: 'sparkles-outline',
            label: t('settings.privacyDetails.aiAllow'),
            kind: 'toggle',
            switchValue: aiConsent === true,
            // Until the answer is read the switch would read as off, so it waits instead.
            disabled: aiConsent === null,
            value: revoking
              ? t('settings.privacyDetails.aiTurningOff')
              : aiConsent === null && !isSignedOut
                ? t('settings.privacyDetails.aiChecking')
                : aiConsent && consentedAt
                  ? t('settings.privacyDetails.aiConsentedOn', { date: formatLongDate(new Date(consentedAt)) })
                  : undefined,
            // On opens the consent screen; off withdraws on the server first. Nothing until read.
            onToggle: (on) => {
              if (aiConsent === null) return;
              void oneFlipPerAccount(account, async () => {
                if (on) pushOnce('/ai-consent');
                else await withdrawAiConsent();
              });
            },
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
