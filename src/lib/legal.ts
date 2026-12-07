// The legal documents live on the website (PHASE4_ROWS.md row 35). Every legal
// link in the app opens them through useOpenLegalPage, in the in-app Safari sheet.
import { useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import * as WebBrowser from 'expo-web-browser';

import { showToast } from '@/components/display/toastStore';

export const LEGAL_URLS = {
  privacy: 'https://lume.fit/privacy',
  terms: 'https://lume.fit/terms',
} as const;

export type LegalPage = keyof typeof LEGAL_URLS;

/** Opens a legal page in the in-app browser. If it cannot open, a short notice
 *  gives the URL instead. Resolves once the sheet is closed or the notice shown.
 *  A second tap while a page is open does nothing: the browser opens one sheet. */
export function useOpenLegalPage(): (page: LegalPage) => Promise<void> {
  const { t } = useTranslation();
  const opening = useRef(false);
  return useCallback(
    async (page) => {
      if (opening.current) return;
      opening.current = true;
      const url = LEGAL_URLS[page];
      try {
        await WebBrowser.openBrowserAsync(url);
      } catch {
        showToast({ message: t('legal.openFailed', { url }), tone: 'error' });
      } finally {
        opening.current = false;
      }
    },
    [t],
  );
}
