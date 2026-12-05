// Centralized navigation helper (Task 4). typedRoutes is enabled, so static
// literal routes passed to router.push are type-checked. The onboarding flow and
// the add-menu build their target paths dynamically (string), which typedRoutes
// can't infer — so this helper centralizes the one unavoidable string→Href cast
// in a single place instead of nine scattered `as never` casts at call sites.
import { useCallback, useRef } from 'react';
import { router, useFocusEffect, type Href } from 'expo-router';

export function navigate(href: Href | string): void {
  router.push(href as Href);
}

/** One push per visit: a quick second tap would open the screen twice. Coming back into
 *  focus arms it again, and so does rearm(). prepare runs only for the push that goes ahead,
 *  so a blocked second tap changes nothing. */
export function usePushOnce(): { pushOnce: (href: Href, prepare?: () => void) => void; rearm: () => void } {
  const opening = useRef(false);
  const rearm = useCallback(() => {
    opening.current = false;
  }, []);
  useFocusEffect(rearm);
  const pushOnce = useCallback((href: Href, prepare?: () => void) => {
    if (opening.current) return;
    opening.current = true;
    prepare?.();
    router.push(href);
  }, []);
  return { pushOnce, rearm };
}

/** Read again when the screen comes back into focus, for a list another screen edits and
 *  then goes back from. The first focus is the mount, which already reads. */
export function useRevalidateOnReturn(revalidate: () => void): void {
  const focused = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (focused.current) revalidate();
      focused.current = true;
    }, [revalidate]),
  );
}

// Same single-cast seam for replace — used when a sheet should hand off to a
// full-screen flow (the sheet is replaced, not stacked under the new screen).
export function replace(href: Href | string): void {
  router.replace(href as Href);
}

/** Leave a screen or sheet: back to the screen behind it, or to `fallbackPath` when it
 *  was opened with nothing behind it, where back() would do nothing. */
export function closeOrFallback(fallbackPath: Href): void {
  if (router.canGoBack()) router.back();
  else router.replace(fallbackPath);
}

/** Paywall reason for the win back screen: an offer to return, not a refusal. */
export const WINBACK_REASON = 'winback';

// The paywall, told why the entitlement gate refused (a 402's reason). No
// reason opens the paywall without a refusal message.
export function paywallHref(reason?: string): string {
  return reason ? `/onboarding/paywall?reason=${encodeURIComponent(reason)}` : '/onboarding/paywall';
}

// AI consent, told which screen sent the user there, so a granted consent lands
// back on it. Only a screen that replaced itself with consent needs to pass one;
// a pushed consent screen returns by going back.
export function aiConsentHref(from?: string): string {
  return from ? `/ai-consent?from=${encodeURIComponent(from)}` : '/ai-consent';
}
