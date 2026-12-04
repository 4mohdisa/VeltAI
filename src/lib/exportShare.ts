// "Export my data", shared by the Profile home and Privacy: GET /api/export → the iOS share
// sheet (save to Files, AirDrop, mail). Free for every user: access to your own data is
// never plan-gated.
// ponytail: shares the JSON as text — fine for personal data volumes; write to a temp file
// via expo-file-system if exports ever get huge.
import { useRef, useState, useSyncExternalStore } from 'react';
import { Share } from 'react-native';
import { useTranslation } from 'react-i18next';

import { showToast } from '@/components/display/toastStore';
import { api } from '@/lib/api';
import { sessionExpiredToast } from '@/lib/auth/sessionExpiredToast';
import { recordFeatureUse } from '@/lib/feedback/featureUse';
import { queueAccount, subscribe } from '@/lib/offline/queue';

export function useExportShare(): { exporting: boolean; exportData: () => Promise<void> } {
  const { t } = useTranslation();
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

  const exportData = async () => {
    // Signed out, the request would only come back 401.
    if (account === undefined) {
      showToast(sessionExpiredToast());
      return;
    }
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

  return { exporting, exportData };
}
