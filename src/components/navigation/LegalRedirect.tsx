// /legal/privacy and /legal/terms stay as routes so old links never break
// (PHASE4_ROWS.md row 35): they open the website page, then step back.
import { useEffect } from 'react';
import { router } from 'expo-router';

import { useOpenLegalPage, type LegalPage } from '@/lib/legal';

export function LegalRedirect({ page }: { page: LegalPage }): null {
  const open = useOpenLegalPage();
  useEffect(() => {
    void open(page).then(() => (router.canGoBack() ? router.back() : router.replace('/')));
  }, [open, page]);
  return null;
}
