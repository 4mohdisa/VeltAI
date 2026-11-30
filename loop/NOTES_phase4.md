# Lume Loop Notes: Phase 4 (round 749)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. No questions: park owner steps in OWNER_CHECKS_phase4.md. Prompts: up to 8 steps, up to 3 screens or components of one kind, branch rule in every prompt, end with report format.

## State
BUILT 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9 (copy), 23 (Maestro, sign in), 31 (soak). Row 28 BUILT by time box.
Clean bug hunt rounds: 0 of 10. Last full checkpoint: 746. Rounds 747 to 749 not yet covered. Next checkpoint: 750.
748 flag closed (tsc 0, changed Jest passed).

## Blocked on Isa (do not retry)
- RELEASE BLOCKER: apply 20261201000002 to hosted Supabase before row 31 item 3 ships.
- URGENT: scan model shuts down 1 Dec 2026. gemini-3.5-flash-lite set locally. Needs one live scan by Isa.
- Rotate LUME_TEST_GEMINI_API_KEY (printed in past output). Clear transcript.
- Deploy backend before app.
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

## Open work (row 31), in order
1. Offline launch: waits for Clerk cache approval.
2-4. DONE (736-745, 747, 748).
5. NOW: part 1 gym reads (gymRange, gymSchedule) in 749. Part 2 energyRange and aiBrain next. Late read guard and shape check reused from hooks.ts.
6. Server 401 on a token Clerk accepts never ends session. Gate trusts local completed flag. Onboarding user becomes signedIn after refresh. Sign in after offline launch may loop (untested).
7. Link before gate answers may open screen while unknown. Protected screens have no link guard. Strava return has no screen while running.
8. Analytics buffer overwritten after failed read.
9. Failed Keychain delete at sign out ignored (incl. day key). Notification settings (incl. promo opt in) could reach next account.
10. Memory-only saves lost if Keychain unreadable until app closes. Taking back a save while queue unread can return.
11. Onboarding restart at Welcome after failed read.
12. Held edits lost on restart after real conflict. Sending twice may run server learning twice.
13. Late session restore tried once; no network keeps app signed out until relaunch. Hand sign in after slow token read untested.
Also open: an edit or delete the server always fails stays queued with no user message. Late refresh re-read once only. Sheet opened before own edit can undo it.
Then bug hunt, one method per round: Maestro, diff review, verify, read code.

## Parked (full list KNOWN_ISSUES.md; fix only in its row)
Sign out: workout after another sign in counts under that account (queue.ts). Plan and preferences show saved or failed after sign out. ARCHITECTURE.md out of date. Saved food changes and streak freezes never use queue. continueAfterAuth in signup.tsx has no late 401 check. Scan confirm: Save all opens rating prompt before confirm answered. Queue: add counted twice until replay; pipeline timeout where server took scan; server 4xx on confirm drops unsent changes; label scan drops fibre, treats ml as g. Discard: corrected_count includes discards (protected test). Midnight: Nutrition past-day meals; GET /api/gym/today sends no date. Other: Retry-After unread; search with both sources down looks like no results; Retention Apple webhook unsigned; getAnomalies and dismissAnomaly routes missing; 53 console blocks in Jest; 49 id::text queries; 39 npm findings; migrations doc missing 3 migrations; null or {} Gemini output accepted; scan cost unmeasured; failed scans not counted in cap. Clearing reminders that fails is swallowed. Failed cancel of a run's own reminders in device.ts ignored. Foreground while signed out schedules default reminders if permission granted (existing test relies on it). Daily run: a launch run started before Clerk reports the user can repeat after a quick sign in and out.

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
- Writes kept under starting account on 5xx, 429, 408, timeout, lost connection or 401; other 4xx not kept (except 401 on first try); another account's write dropped. Late reads after sign out or switch dropped.
- Late 401 after switch must not end new account's session. API client never re-sends a 401 as another account.
- Queued edits replay independently; one failing edit does not block the rest.
- Onboarding answers bound to the account that gave them. Corrupt lume.onboarding reads as no answers; not deleted.
- Keychain: failed read is not nothing saved; saves re-read first and never overwrite stored data. Launch read over 1 s starts signed out; token kept; a later token restores session.
- Null token does not end session; only a server 401 does. ClerkBridge never dispatches SIGNED_IN.
- Launch links go to the gate first and may drop the screen they name. Links to a running app keep their screen.
- Self 409: fetch row; if it matches a recorded try, adopt and resend once; else real conflict.
- Settings change during a daily run repeats the run once. Day key saved only after a successful run. Sign out during a run stops it.
- Flag rule: one follow up per flagged task; never two closing-check rounds in a row. A report showing tsc and Jest passed closes the flag.
- Offline launch Clerk cache parked until Isa approves.
- Jev ask and stop suggestions not taken: exit rule not met, and Isa forbids ask.
- React Compiler on in Jest for app source only.
- Round 749 prompt rewritten after rejection: one module family (gym reads), five steps, branch rule included.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin (shell defaults to 24). jest --ci, never -u. Full Jest after shared changes. LUME_TEST_DATABASE_URL points at lume_test_local on 127.0.0.1. Timezone mock: src/__tests__/mocks/timeZoneEnvironment.js (Adelaide). Render tests must be *.render.test.tsx. No fast-check. Never print env values. Offline, Clerk getToken returns null. Set fetch after requires in render tests. Reset expo-router storeRef per launch.

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json, storekit/. Existing migrations never edited. src/app/_layout.tsx not in scope for row 31 without Isa's approval.

## Next
Round 749: row 31 item 5 part 1 (gym reads), one family, prompt rewritten after rejection. Round 750: checkpoint (full tsc and full Jest, covers 747 to 749). Round 751 on: item 5 part 2 (energyRange, aiBrain), then 6 to 13. Bug hunt rounds start after row 31 items are done.
Spotted, not fixed: late refresh re-read only once; queued edit before food on screen costs one extra read; sheet opened before own edit can undo it; always-failing edit or delete retries silently.