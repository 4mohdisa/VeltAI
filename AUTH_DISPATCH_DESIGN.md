# Auth dispatch design

Round 723, written from the code as built in rounds 722 and 723. Owner review pending.
Read it next to the Auth section of `DECISIONS.md`.

## Parts

- `src/lib/auth/machine.ts`: pure `transition(state, event)`. A combination that does not apply changes nothing.
- `src/lib/auth/appState.tsx`: holds the state and runs the effects, once per transition. A no-op keeps the last snapshot, so one in the same batch cannot drop effects that have not run yet.
- `src/lib/auth/ClerkBridge.tsx`: connects Clerk, the API client and the machine. It never dispatches `SIGNED_IN`.
- The launch gate (`src/app/index.tsx`), sign up (`src/app/onboarding/signup.tsx`) and the paywall (`src/app/onboarding/paywall.tsx`) own their routing. The machine only learns where the user landed.

## Rules

**Account rule.** An answer counts only for the account that asked. `storeInSession` (`src/lib/data/hooks.ts`) drops an answer, or a failure, that arrives after the queue's session changed. The API client does not report a 401 once the token account has changed. `continueAfterAuth` in sign up does not use `storeInSession`: the account may not be recorded yet.

**Offline rule.** On the checks below, a null Clerk token does not end a session, because Clerk answers null for a live session offline. `isLive` in `ClerkBridge` then asks `GET /api/onboarding`. Only a 401 ends the session. No network, a 5xx, a 402 and a success all keep it.

**Launch link rule.** A link that launches the app opens the launch gate, not the screen it names (`src/app/+native-intent.tsx`, round 724). A link to the running app opens its screen.

## Events

| Event | Sent from | Machine | Account rule | Offline rule |
|---|---|---|---|---|
| `COLD_START` | Launch gate, when it picks a destination | No session: `signedOut`. Not onboarded: `onboarding`. Onboarded: `signedIn`, then one `revalidateSession`. No route | The gate's read uses `storeInSession`; an answer for another account is asked again. Nothing is sent after the gate unmounts | Server unreachable: `hasCompletedOnboarding` is the local flag, and the gate ends nothing. The revalidation follows the offline rule |
| `SIGNED_IN` | Sign up, after Clerk activates the session and the status check settles; also when Clerk says a session already exists | `signedIn` or `onboarding`. No effects | Not applied (see above) | Status check failed: the local flag decides. A 402 sends `hasCompletedOnboarding: false` |
| `ONBOARDING_COMPLETED` | Paywall, after the answers are saved or a finished record is found, and the local flag is written | `onboarding` becomes `signedIn`; any other state stays. No effects | Both reads use `storeInSession`; nothing is sent for another account | A failed save sends nothing |
| `UNAUTHORIZED` (401 path) | API client, through `ClerkBridge` | `signedIn` or `onboarding` becomes `expired`, effect `refreshToken`; other states stay, so parallel 401s refresh once | The API client and `storeInSession` both drop it after an account change | A forced refresh; a null token follows the offline rule |
| `FOREGROUND_AFTER_IDLE` (30 minute check) | `AppStateProvider`, on a return after more than 30 minutes in the background | Only in `signedIn`: effect `revalidateSession`. Not valid: `TOKEN_EXPIRED`, then the refresh | `storeInSession` around the token and around the whole check | The offline rule |

**401 path in full.** Request gets a 401, the API client forces one token refresh and retries. Still a 401: `UNAUTHORIZED`, `expired`, and the machine forces its own refresh.

- A token, or no token and no 401 from the server: `REFRESH_SUCCEEDED`, `signedIn`. Nothing is replayed; `retryFailedRequest` does nothing.
- No token and a 401 from the server: `REFRESH_FAILED`, `signedOut`. The stores are purged (the onboarding answers and the same account's unsent writes are kept), Clerk signs out, sign in opens and the expired message shows.

**Other ways a session ends.** `SESSION_ENDED` from the gate, sign up or the paywall on a 401; from the paywall when the answers belong to an account that is not signed in; from `ClerkBridge` when Clerk drops the session itself. `SIGN_OUT` and `ACCOUNT_DELETED` come from the user.

## Differences from DECISIONS.md

Each has a line in `DECISIONS.md` marked "Round 722 as built, owner review pending". Some are older than round 722.

1. "Nothing else computes auth state": the gate uses Clerk's `isSignedIn` and the local flag, and sign up and the paywall route on their own answers. Only `DebugOverlay` reads the machine's state.
2. "`deleted` hard-skips cached data": nothing calls `mayHydrateCachedData` in the app.
3. "The server's onboarding status is the truth": the gate opens the tabs when the local flag says completed, even when the server answers not completed. Sign up follows the server.
4. "Exactly one forced refresh, sign-out if it fails": there are at least two (the API client's and the machine's), the server check can add one more, and a failed refresh alone no longer signs out.
5. "The deletion purge echoes back as a sign-out": `ClerkBridge` consumes an app sign-out and dispatches nothing, and reports any other end as `SESSION_ENDED`.
6. "`resetAllStores()` purges every store": an expired session keeps the onboarding answers.
7. "Hosted paywall, dismissing it completes onboarding": the paywall is the app's own, and it sends `ONBOARDING_COMPLETED` only for a saved or found record. With billing on, it saves only once a plan is confirmed.

## Known gaps

- A link to the running app that arrives before the gate has its answer still opens its screen while the machine is `unknown`. The gate stays mounted under it. Not tested.
- A server that rejects a token Clerk accepts never ends the session through the 401 path: every refresh succeeds.
- `REFRESH_SUCCEEDED` always lands in `signedIn`, also when the user was in `onboarding`.
