# Lume Loop Notes: Phase 4 (round 760)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. No questions: park owner steps in OWNER_CHECKS_phase4.md. Prompts: one screen or component per prompt, max 5 numbered steps (up to 8 allowed by override 5, but keep it small), branch rule, report format.

## State
BUILT 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9 (copy), 23 (Maestro sign in), 31 (soak). Row 28 BUILT by time box.
Clean bug hunt rounds: 0 of 10.
Last full checkpoint: 758 (tsc 0; Jest 422 suites, 3,490 tests). Round 759: leaving screen shape check, one file, tsc 0, 17 of 17 tests in its file; full Jest not run. Round 760: full checkpoint running (answers the 759 flag). Next scheduled checkpoint: 770.
Rounds 756 and 757 not logged in row 31 (no reconstruction).

## Blocked on Isa (do not retry)
- RELEASE BLOCKER: apply 20261201000002 to hosted Supabase before row 31 item 3 ships.
- URGENT: scan model shuts down 1 Dec 2026. Needs one live scan by Isa.
- Rotate LUME_TEST_GEMINI_API_KEY (printed earlier). Clear transcript.
- Deploy backend (discard change) before app.
- Design calls: scan removed then sign out; 403 vs 404 for another user's live food; queue keys, idempotency, pool size, migrations, privacy wording.
- Copy: consent, win back, leaving, target weight, paywall terms, retention message, web legal and FAQ, Terms free tier, Summary gym error.
- Apple and RevenueCat: Retention access, sandbox, product IDs, prices. Push and HealthKit device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account, Maestro.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; drop of another account's write after sign in; onboarding answers cleared on sign in; AUTH_DISPATCH_DESIGN.md and eight DECISIONS.md lines; launch links may drop the screen they name.
- Accept Clerk __experimental_resourceCache for offline launch (PRIVACY_DATA.md needs a line).
- Pins: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4.
- Privacy: unsent food names stay in Keychain after sign out until that user returns.
- Owner checks: real iPhone Keychain launch; real Clerk sign in, revoked session, 30 min airplane mode return.

## Decisions from Isa
- Scan model APPROVED (gemini-3.5-flash-lite).
- Unsent saves after expired session: keep, send after sign in; clear only for a different account. Same for deliberate sign out.
- Row 28 stays BUILT. Overrides 1 to 7 stand.

## Open work (row 31)
1. Offline launch: waits for Clerk cache approval.
2-4. DONE.
5. Done: gym reads, aiBrain, energyRange.ts (751), energy.ts (753), leaving screen (759). Next: feedback screen shape check (readInSession, wrong shape counts as failed read, tests). Then brain profile isError and Today energy error state if time box allows.
6. Server 401 on a token Clerk accepts never ends session. Gate trusts local completed flag. Onboarding user becomes signedIn after refresh. Sign in after offline launch may loop (untested).
7. Link before gate answers may open screen while unknown. Protected screens have no link guard. Strava return has no screen while running.
8. Analytics buffer overwritten after failed read.
9. Failed Keychain delete at sign out ignored (incl. day key). Notification settings (incl. promo opt in) could reach next account.
10. Memory-only saves lost if Keychain unreadable until app closes. Taking back a save while queue unread can return.
11. Onboarding restarts at Welcome after failed read.
12. Held edits lost on restart after real conflict. Sending twice may run server learning twice.
13. Late session restore tried once; no network keeps app signed out until relaunch. Hand sign in after slow token read untested.
Also: always-failing edit or delete stays queued with no user message. Late refresh re-reads once only. Sheet opened before own edit can undo it. Brain profile card ignores isError (design call). Training screen shows no error. Today energy card shows no error.
Then bug hunt, one method per round: Maestro, diff review, verify, read code.

## Parked (full list KNOWN_ISSUES.md; fix only in its row)
Sign out: workout after another sign in counts under that account (queue.ts). Plan and preferences show saved or failed after sign out. ARCHITECTURE.md out of date. Saved food changes and streak freezes never use queue. Scan confirm: Save all opens rating prompt before confirm answered. Discard: corrected_count includes discards (protected test). Midnight: Nutrition past-day meals; GET /api/gym/today sends no date. Other: Retry-After unread; search with both sources down looks like no results; Retention Apple webhook unsigned; getAnomalies and dismissAnomaly routes missing; 53 console blocks in Jest; 49 id::text queries; 39 npm findings. Foreground while signed out schedules default reminders if permission granted (existing test relies on it). gymShapes.ts holds shared helpers and energy shapes; rename to energyShapes.ts when convenient. Sending a reason on leaving screen not tied to session (late toast possible).

## Decisions (compressed)
- Local Postgres and sandbox keys only. Deploys are Isa's.
- English only. es and fr untouched. Parity: es and fr have no keys missing from en. New strings en only.
- Onboarding: target optional; calorie floor 1500 (1200 female). 402 opens /onboarding/paywall.
- Deletion: Clerk first, then rows; Clerk 404 counts as deleted.
- AI consent gated on server. Live AI only in row 20, LUME_TEST_LIVE_AI=1, max 30 a day.
- Only src/lib/billing/purchases.ts imports RevenueCat. Trial only when store says eligible. No price text in Apple messages. Retention flag off.
- No food, body or workout values in analytics. Analytics and notifications off by default.
- Health null when not granted. Snapshots by hand, never -u. Rows 16-17: rollback is forward fix only.
- Scan body 24 MB, image 15 MB decoded. Unknown food figures show en dash, never 0.
- Writes kept under starting account on 5xx, 429, 408, timeout, lost connection or 401; other 4xx not kept (except 401 on first try); another account's write dropped. Late reads after sign out or switch dropped. Wrong-shaped answers count as failed reads, never empty.
- Queued edits and deletes replay independently; isRetryable alone decides what queues.
- Onboarding answers bound to the account that gave them. Corrupt lume.onboarding reads as no answers; not deleted.
- Keychain: failed read is not nothing saved; saves re-read first and never overwrite stored data. Launch read over 1 s starts signed out; token kept; later token restores session.
- Null token does not end session; only server 401 does. ClerkBridge never dispatches SIGNED_IN.
- Launch links go to gate first and may drop the named screen. Links to a running app keep their screen.
- Self 409: fetch row; if it matches a recorded try, adopt and resend once; else real conflict. PATCH sends no Idempotency-Key.
- Settings change during daily run repeats run once. Day key saved only after successful run. Sign out stops run.
- storeInSession lives in session.ts to avoid circular import; hooks.ts still exports it.
- Flag rule: one follow-up per flagged task; never two closing-check rounds in a row.
- React Compiler on in Jest for app source only.
- Jev signals: advisory only; not mentioned to Claude Code.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin (shell defaults to 24). jest --ci, never -u. Full Jest after shared changes. LUME_TEST_DATABASE_URL points at lume_test_local on 127.0.0.1. Timezone mock: src/__tests__/mocks/timeZoneEnvironment.js (Adelaide). Render tests are *.render.test.tsx. Offline, Clerk getToken returns null. Set fetch after requires in render tests. hooks.ts has no shape check; use readInSession. zsh does not split unquoted variables. No git commands by Claude Code.

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json, storekit/. Existing migrations never edited. src/app/_layout.tsx not in scope for row 31 without Isa's approval.

## Next
Round 760: full checkpoint (tsc and full Jest, no edits unless a gate fails). Round 761: feedback screen shape check (one screen). Then brain profile isError, Today energy error state if still in row 31 time box. Bug hunt starts after row 31 items are done.
Spotted, not fixed: always-failing edit or delete retries silently; failed Keychain deletes ignored; analytics buffer overwritten after failed read (not rechecked); signed-out foreground schedules default reminders; energy figure on Today card has no error state; brain profile card ignores isError; training screen shows no error; mounted screens keep loaded data after account switch.