# Lume Loop Notes: Phase 4 (round 735)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. No questions: park owner steps in OWNER_CHECKS_phase4.md. Prompts: max 5 numbered steps, one task, state branch rule, end with report format.

## State
BUILT 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9 (copy), 23 (Maestro, sign in), 31 (soak). Row 28 BUILT by time box.
Clean bug hunt rounds: 0 of 10.
Round 734 offline launch: reproduced, not fixed (needs _layout.tsx; parked for Isa). launchOffline.render.test.tsx holds it as test.failing.
Round 735: checkpoint, full tsc and full Jest, no file changes.

## Blocked on Isa (do not retry)
- URGENT: scan model shuts down 1 Dec 2026. gemini-3.5-flash-lite set locally. Needs one live scan by Isa.
- Rotate LUME_TEST_GEMINI_API_KEY (printed in past output). Clear transcript.
- Apply 20261201000002 to hosted Supabase (until then scan food delete 500s). Deploy backend before app.
- Scan removed then sign out before answer: design call on queue and poller.
- 403 vs 404 for another user's live food.
- Copy: consent, win back, leaving, target weight, paywall terms, retention message, web legal and FAQ, Terms free tier, Summary gym error.
- Apple and RevenueCat: Retention access, sandbox, product IDs, prices. Push and HealthKit device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account, Maestro.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; drop of another account's write after sign in (709, 710); onboarding answers cleared on sign in (716); wiring and offline rule from 722 (AUTH_DISPATCH_DESIGN.md, eight DECISIONS.md lines owner review pending); launch links may drop the screen they name (725).
- NEW: accept Clerk experimental __experimental_resourceCache on ClerkProvider (_layout.tsx) to fix the offline launch. It keeps the Clerk profile and session in the Keychain. PRIVACY_DATA.md would need a line.
- Pins: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4.
- Design calls in OWNER_CHECKS_phase4.md: queue keys, idempotency, pool size, migrations, privacy wording.
- Privacy: unsent food names stay in Keychain after sign out until that user returns. Check PRIVACY_DATA.md wording.

## Decisions from Isa
- Scan model APPROVED (gemini-3.5-flash-lite for photo, pipeline, label).
- Unsent saves after expired session: keep, send after sign in; clear only for a different account. Same for deliberate sign out.
- Row 28 stays BUILT. Overrides 1 to 7 stand.

## Open work (row 31), in order
1. Offline launch (round 734): Clerk retries 37 s, then reports signed out and the gate opens onboarding. Fix waits for Isa's answer on the Clerk cache. If approved: add cache, test reconnect, sign out clearing, offline wait, failed Keychain read.
2. Notification settings after failed Keychain read (switch saves defaults over the rest). NEXT after checkpoint.
3. Keychain unreadable over 1 s at launch: app starts signed out for that launch, token kept.
4. Edit answered by an unreadable 2xx or late 5xx is not queued; next edit can conflict with itself.
5. After a 429 or 5xx drops a first edit, its value stays on screen until refresh.
6. Replay before food on screen, answer lost: next edit can conflict.
7. Later: reads outside hooks.ts (gymRange, energyRange, gymSchedule, aiBrain). Saved value of right type but unknown still accepted.
8. Server rejecting a token Clerk accepts never ends the session (401 path). Launch gate trusts local completed flag. Onboarding user becomes signedIn after refresh. Signing in after offline launch may loop (untested).
9. Link to running app before gate answers may open its screen while unknown. Protected screens have no guard for links. Strava return has no screen while running.
10. Analytics: unsent events can be written over after a failed read.
11. Memory-only saves lost if Keychain stays unreadable until app closes. Taking back a save while queue unread can return.
12. Onboarding restart at Welcome after failed read.
13. Owner check: sign in on device with real Clerk, revoked session, return after 30 min in airplane mode.
14. Held edits lost on restart after real conflict. Sending twice may run server learning twice.
Then bug hunt methods, one per round: Maestro, diff review, verify, read code.
Row 31 needs one line per fix in PHASE4_ROWS.md.

## Parked (full list KNOWN_ISSUES.md; fix only in its row)
- Sign out: workout after another sign in counts under that account (queue.ts). Plan and preferences show saved or failed after sign out. ARCHITECTURE.md out of date. Two sign out test titles out of date. Saved food changes and streak freezes never use the queue.
- continueAfterAuth in signup.tsx has no late 401 check.
- Scan confirm: Save all gives haptic and opens rating prompt before confirm is answered. Refused food add stays on screen as logged.
- Queue: add counted twice until replay; add during week load can go missing; pipeline timeout where server took scan; gym/session.tsx:655 replace stacks tabs; already_checked_in not tied to date; server 4xx on confirm drops unsent changes; label scan drops fibre, treats ml as g.
- Discard: corrected_count includes discards (protected test); AccuracySummary lists a food as over and under.
- Midnight: Nutrition past-day meals in Meals today; weekly chart reads week twice; Summary Macros 0 on past day; GET /api/gym/today sends no date; workout across midnight saved under new day.
- Other: Retry-After unread; search with both sources down looks like no results; AU table macros as 0; Retention Apple webhook unsigned; getAnomalies and dismissAnomaly routes missing; 53 console blocks in Jest; 49 id::text queries; 39 npm findings; migrations doc missing 20260719000001, 20260911000001, 20261130000001; null or {} Gemini output accepted; scan cost unmeasured; failed scans not counted in cap.

## Decisions (never delete, compressed)
- Local Postgres and sandbox keys only. Deploys are Isa's.
- English only at launch. es and fr untouched. Parity: es and fr have no keys missing from en. New strings en only.
- Onboarding: target optional; calorie floor 1500 (1200 female). 402 opens /onboarding/paywall.
- Deletion: Clerk first, then rows; Clerk 404 counts as deleted.
- AI consent gated on server; Anthropic only when LLM_PROVIDER=claude. Live AI only in row 20, LUME_TEST_LIVE_AI=1, max 30 a day.
- Only src/lib/billing/purchases.ts imports RevenueCat. Trial only when store says eligible. No price text in Apple messages. Retention flag off.
- No food, body or workout values in analytics. Analytics and notifications off by default.
- Health null when not granted. Snapshots by hand, never -u. Rows 16-17: rollback is forward fix only.
- Scan body 24 MB, image 15 MB decoded. Unknown food figures show en dash, never 0.
- Queued writes counted via shared queuedCreates helper and withLocalChanges. Direct scan removal sends no save or discard; poller stops at sign out.
- Writes keep under starting account on 5xx, timeout, lost connection or 401; 4xx not kept; another account's write dropped. Late reads after sign out or switch dropped (storeInSession).
- Late 401 after switch must not end the new account's session. API client never re-sends a 401 as another account.
- Onboarding answers bound to the account that gave them. Corrupt lume.onboarding reads as no answers; value ignored, not deleted.
- Keychain: a failed read is not treated as nothing saved; saves re-read first and never overwrite stored data (730).
- Null token does not end session; only a server 401 does (722, 723). SIGNED_IN, COLD_START, ONBOARDING_COMPLETED dispatched; machine does not route on them. ClerkBridge never dispatches SIGNED_IN.
- Launch links go to the gate first and may drop the screen they name (725). Links to a running app keep their screen.
- Self 409 fix (728): on 409 the app fetches the row; if it matches a recorded try it adopts and resends once; otherwise a real conflict.
- Flag rule: one follow up per flagged task; never two closing-check rounds in a row.
- Round 735: checkpoint (full tsc and Jest, no file changes) after an automatic partly done flag on 734.
- Offline launch fix needs Isa's approval for the experimental Clerk cache. Parked, not applied (735).
- Checkpoints: 720, 726, 729, 731, 734 (moved to 735), next 740.
- Jev ask and stop suggestions not taken: exit rule not met, and Isa forbids ask.
- Scan-then-sign-out stays blocked. React Compiler on in Jest for app source only.
- Prompts capped at 5 numbered steps and one task, and must state the branch rule.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin (shell defaults to 24). Use jest --ci, never -u. Full Jest after shared changes. LUME_TEST_DATABASE_URL points at lume_test_local on 127.0.0.1. Timezone env: src/__tests__/mocks/timeZoneEnvironment.js (Adelaide). Render tests must be *.render.test.tsx. No fast-check. Never print env values. Offline, Clerk getToken returns null. Set fetch after requires in render tests. Reset expo-router storeRef per launch.

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json, storekit/. Existing migrations never edited. src/app/_layout.tsx not in scope for row 31 without Isa's approval.

## Next
Round 735: checkpoint, full tsc and full Jest, no changes (this round). Round 736: notification settings after failed Keychain read (item 2).