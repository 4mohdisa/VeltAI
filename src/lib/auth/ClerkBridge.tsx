// ClerkBridge — the runtime glue between Clerk and everything Phase 13 built.
// Rendered INSIDE ClerkProvider AND AppStateProvider (hooks from both), only
// when a Clerk key is configured. It:
//   1. registers the API client's token provider + 401 forced-refresh handler
//   2. registers the machine's refresh/validate runtime (configureAuthRuntime)
//   3. registers the sign-out executor (machine-initiated sign-outs end the
//      Clerk session too)
//   4. observes isSignedIn and reports a session Clerk ended on its own
//      (SESSION_ENDED); an app-initiated sign-out has already purged and routed
//   5. ties RevenueCat identity to the Clerk user id (logIn / logOut)
//   6. re-registers the push token once per signed-in session, after Clerk has
//      loaded, so the POST carries a session and never meets a 401 at launch
//   7. tells the offline queue whose writes it may send, and sends them at sign-in
//   8. gives the onboarding answers on the device to the account that signs in, or
//      clears another's
//   9. restores the session when the launch went on without a slow or failed token read
// Clerk is the source of truth for identity; the machine derives app state.
import { useEffect, useRef } from 'react';
import { getClerkInstance, useAuth } from '@clerk/clerk-expo';
import { router } from 'expo-router';

import { api, setAuthTokenProvider, setTokenAccount, setTokenRefreshHandler, setUnauthorizedHandler } from '@/lib/api';
import { onAuthUserChanged } from '@/lib/billing/purchases';
import { storeInSession } from '@/lib/data/hooks';
import { restorePushToken } from '@/lib/notifications/pushToken';
import { flush, setQueueAccount } from '@/lib/offline/queue';
import { claimOnboardingAnswers } from '@/lib/stores/onboarding';
import { useAppState, configureAuthRuntime } from './appState';
import { classifyConnectivity } from './machine';
import { consumeAppSignOut, registerSignOutExecutor } from './signOutSeam';
import { takeLateToken } from './tokenCache';

/** Clerk loaded signed out without its token. With the token found, asks Clerk again and
 *  hands a session it answers with to the launch gate. A failure leaves the token stored. */
async function restoreSession(): Promise<void> {
  const clerk = getClerkInstance();
  await clerk.client?.reload();
  const session = clerk.client?.lastActiveSessionId;
  if (!session || clerk.session) return;
  await clerk.setActive({ session });
  if (clerk.session) router.replace('/');
}

export function ClerkBridge(): null {
  const { isLoaded, isSignedIn, userId, getToken, signOut } = useAuth();
  const { dispatch } = useAppState();
  const prevSignedIn = useRef<boolean | null>(null);
  const pushTokenFor = useRef<string | null>(null);

  // Seams that don't depend on auth state — register once per getToken identity.
  useEffect(() => {
    setAuthTokenProvider(() => getToken().catch(() => null));
    setTokenRefreshHandler(() => getToken({ skipCache: true }).catch(() => null));
    setUnauthorizedHandler(() => dispatch({ type: 'UNAUTHORIZED' }));
    // Offline, Clerk answers null for a live session, so only the server ends one.
    const isLive = async (options?: { skipCache: boolean }): Promise<boolean> => {
      let hasToken = false;
      const sameSession = await storeInSession(getToken(options).catch(() => null), (token) => {
        hasToken = token != null;
      });
      if (hasToken || !sameSession) return true;
      return api.onboarding.get().then(
        () => true,
        (e) => classifyConnectivity(e) !== 'sessionExpired',
      );
    };
    configureAuthRuntime({ refresh: () => isLive({ skipCache: true }), validate: () => isLive() });
    registerSignOutExecutor(() => signOut().then(() => undefined));
    return () => {
      setTokenRefreshHandler(null);
      registerSignOutExecutor(null);
    };
  }, [getToken, signOut, dispatch]);

  useEffect(() => {
    void takeLateToken()
      ?.then((token) => (token === null ? undefined : restoreSession()))
      .catch(() => undefined);
  }, []);

  // Identity transitions. NOTE deliberate asymmetry (see DECISIONS): the signup
  // screen owns post-SIGN-IN routing (it checks the server's onboarding status —
  // the local store is empty on a fresh install), so the bridge does NOT dispatch
  // SIGNED_IN; it only reports the RevenueCat identity, re-registers the push
  // token and detects sign-OUT
  // (session ended by the user or revoked remotely) → machine purge + routing.
  useEffect(() => {
    if (!isLoaded) return;
    const was = prevSignedIn.current;
    prevSignedIn.current = isSignedIn;
    setTokenAccount(userId ?? null);

    if (isSignedIn) {
      consumeAppSignOut(); // a flag left by an earlier sign-out no longer applies
      void onAuthUserChanged(userId ?? null);
      void setQueueAccount(userId ?? null).then(flush);
      if (userId) claimOnboardingAnswers(userId);
      if (userId && pushTokenFor.current !== userId) {
        pushTokenFor.current = userId;
        void restorePushToken();
      }
      return;
    }
    pushTokenFor.current = null;
    void onAuthUserChanged(null);
    void setQueueAccount(null);
    if (was === true && !consumeAppSignOut()) dispatch({ type: 'SESSION_ENDED' });
  }, [isLoaded, isSignedIn, userId, dispatch]);

  return null;
}
