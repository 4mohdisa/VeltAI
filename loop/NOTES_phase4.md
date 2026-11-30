# Lume Loop Notes: Phase 4 (round 744)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. No questions: park owner steps in OWNER_CHECKS_phase4.md. Prompts: max 5 numbered steps, up to 3 screens of one kind, branch rule, end with report format.

## State
BUILT 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9 (copy), 23 (Maestro, sign in), 31 (soak). Row 28 BUILT by time box.
Clean bug hunt rounds: 0 of 10. Checkpoints passed: 720, 726, 729, 731, 734, 735, 738, 740. Next checkpoint: 745 (tsc and full Jest).
Offline launch (row 31): reproduced, not fixed. Needs _layout.tsx and Isa's Clerk cache approval. launchOffline.render.test.tsx holds it as test.failing.

## Blocked on Isa (do not retry)
- URGENT: scan model shuts down 1 Dec 2026. gemini-3.5-flash-lite set locally. Needs one live scan by Isa.
- Rotate LUME_TEST_GEMINI_API_KEY (printed in past output). Clear transcript.
- Apply 20261201000002 to hosted Supabase. Deploy backend before app.
- Scan removed then sign out before answer: design call on queue and poller.
- 403 vs 404 for another user's live food.
- Copy: consent, win back, leaving, target weight, paywall terms, retention message, web legal and FAQ, Terms free tier, Summary gym error.
- Apple and RevenueCat: Retention access, sandbox, product IDs, prices. Push and HealthKit device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account, Maestro.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; drop of another account's write after sign in; onboarding answers cleared on sign in; AUTH_DISPATCH_DESIGN.md and eight DECISIONS.md lines; launch links may drop the screen they name.
- Accept Clerk __experimental_resourceCache on ClerkProvider for offline launch. PRIVACY_DATA.md needs a line.
- Pins: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4.
- Design calls in OWNER_CHECKS_phase4.md: queue keys, idempotency, pool size, migrations, privacy wording.
- Privacy: unsent food names stay in Keychain after sign out until that user returns.
- Owner check: real iPhone Keychain launch check (row 31 item 3).

## Decisions from Isa
- Scan model APPROVED (gemini-3.5-flash-lite).
- Unsent saves after expired session: keep, send after sign in; clear only for a different account. Same for deliberate sign out.
- Row 28 stays BUILT. Overrides 1 to 7 stand.

## Open work (row 31), in order
1. Offline launch: waits for Clerk cache answer. If approved: add cache, test reconnect, sign out clearing, offline wait, failed Keychain read.
2. DONE: 736 to 743 (notification settings, daily.ts reminders, launch Keychain read, checkpoints, settings change repeat, sign out during daily run, clearReminders on sign out mid schedule).
3. NOW (744): edit answered by unreadable 2xx or late 5xx not queued (item 4 below).
4. Next (745 checkpoint, then): after 429 or 5xx drops a first edit, value stays on screen until refresh.
5. Replay before food on screen, answer lost: next edit can conflict.
6. Later: reads outside hooks.ts (gymRange, energyRange, gymSchedule, aiBrain). Wrong but right-type saved value accepted.
7. Server rejecting a token Clerk accepts never ends session (401). Gate trusts local completed flag. Onboarding user becomes signedIn after refresh. Sign in after offline launch may loop (untested).
8. Link before gate answers may open screen while unknown. Protected screens have no link guard. Strava return has no screen while running.
9. Analytics buffer overwritten after failed read.
10. Failed Keychain delete at sign out ignored (incl. day key). Notification settings (incl. promo opt in) could reach next account.
11. Memory-only saves lost if Keychain unreadable until app closes. Taking back a save while queue unread can return.
12. Onboarding restart at Welcome after failed read.
13. Owner check: real Clerk sign in, revoked session, return after 30 min airplane mode.
14. Held edits lost on restart after real conflict. Sending twice may run server learning twice.
15. Late session restore tried once; no network keeps app signed out until relaunch. Signing in by hand after slow token read untested.
Then bug hunt, one method per round: Maestro, diff review, verify, read code.
Row 31 needs one line per fix in PHASE4_ROWS.md.

## Parked (full list KNOWN_ISSUES.md; fix only in its row)
Sign out: workout after another sign in counts under that account (queue.ts). Plan and preferences show saved or failed after sign out. ARCHITECTURE.md out of date. Saved food changes and streak freezes never use queue. continueAfterAuth in signup.tsx has no late 401 check. Scan confirm: Save all opens rating prompt before confirm answered. Queue: add counted twice until replay; pipeline timeout where server took scan; server 4xx on confirm drops unsent changes; label scan drops fibre, treats ml as g. Discard: corrected_count includes discards (protected test). Midnight: Nutrition past-day meals; GET /api/gym/today sends no date. Other: Retry-After unread; search with both sources down looks like no results; Retention Apple webhook unsigned; getAnomalies and dismissAnomaly routes missing; 53 console blocks in Jest; 49 id::text queries; 39 npm findings; migrations doc missing 3 migrations; null or {} Gemini output accepted; scan cost unmeasured; failed scans not counted in cap. Clearing reminders that fails is swallowed (stays until next set). Failed cancel of a run's own reminders in device.ts ignored. Foreground while signed out schedules default reminders if permission granted (existing test relies on it). Daily run: a launch run started before Clerk reports the user can repeat after a quick sign in and out.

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
- Writes keep under starting account on 5xx, timeout, lost connection or 401; 4xx not kept; another account's write dropped. Late reads after sign out or switch dropped.
- Late 401 after switch must not end new account's session. API client never re-sends a 401 as another account.
- Onboarding answers bound to the account that gave them. Corrupt lume.onboarding reads as no answers; not deleted.
- Keychain: failed read is not nothing saved; saves re-read first and never overwrite stored data. Launch read over 1 s starts signed out; token kept; a later token restores session.
- Null token does not end session; only a server 401 does. ClerkBridge never dispatches SIGNED_IN.
- Launch links go to the gate first and may drop the screen they name. Links to a running app keep their screen.
- Self 409: fetch row; if it matches a recorded try, adopt and resend once; else real conflict.
- Settings change during a daily run repeats the run once (741). Day key saved only after a successful run. Sign out during a run stops it (742). Reminders cleared once if sign out lands mid schedule (743).
- Flag rule: one follow up per flagged task; never two closing-check rounds in a row. A report showing tsc and Jest passed closes the flag. 743 closed by tsc 0 and changed Jest passing.
- Offline launch Clerk cache parked until Isa approves.
- Jev ask and stop suggestions not taken: exit rule not met, and Isa forbids ask.
- React Compiler on in Jest for app source only.
- Prompts: max 5 numbered steps (loop rule). Every prompt states the loop/phase4 branch rule.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin (shell defaults to 24). jest --ci, never -u. Full Jest after shared changes. LUME_TEST_DATABASE_URL points at lume_test_local on 127.0.0.1. Timezone mock: src/__tests__/mocks/timeZoneEnvironment.js (Adelaide). Render tests must be *.render.test.tsx. No fast-check. Never print env values. Offline, Clerk getToken returns null. Set fetch after requires in render tests. Reset expo-router storeRef per launch.

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json, storekit/. Existing migrations never edited. src/app/_layout.tsx not in scope for row 31 without Isa's approval.

## Next
Round 744: item 4 (this prompt). Round 745: checkpoint (tsc and full Jest). Then items 4 and 5 onward. Bug hunt rounds start after row 31 items are done.