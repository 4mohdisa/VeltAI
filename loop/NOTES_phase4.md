# Lume Loop Notes: Phase 4 (round 728)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. No questions: park owner steps in OWNER_CHECKS_phase4.md. Prompts: max 5 numbered steps, one task, state the branch rule, end with report format.

## State
BUILT 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9 (copy), 23 (Maestro, sign in), 31 (soak). Row 28 BUILT by time box.
Clean bug hunt rounds: 0 of 10.
Round 726: tsc 0, full Jest 413 suites and 3,063 tests green, ESLint 0 on touched files.
Round 727: design only (OFFLINE_EDIT_409_DESIGN.md). Checks not run; flag handled by round 728 checks.

## Blocked on Isa (do not retry)
- URGENT: scan model shuts down 1 Dec 2026. gemini-3.5-flash-lite set locally. Needs one live scan by Isa.
- Rotate LUME_TEST_GEMINI_API_KEY (printed in past output). Clear transcript.
- Apply 20261201000002 to hosted Supabase (until then scan food delete 500s). Deploy backend before app.
- Scan removed then sign out before answer: design call on queue and poller.
- 403 vs 404 for another user's live food.
- Copy: consent, win back, leaving, target weight, paywall terms, retention message, web legal and FAQ, Terms free tier, Summary gym error.
- Apple and RevenueCat: Retention access, sandbox, product IDs, prices. Push and HealthKit device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account, Maestro.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; drop of another account's write after sign in (709, 710); onboarding answers cleared on sign in (716); wiring and offline rule from 722 (AUTH_DISPATCH_DESIGN.md and eight DECISIONS.md lines marked owner review pending, seven from 722 and one from 725); launch links may drop the screen they name (725).
- Pins: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4.
- Design calls in OWNER_CHECKS_phase4.md: queue keys, idempotency, pool size, migrations, privacy wording.
- Privacy: unsent food names stay in Keychain after sign out until that user returns. Check PRIVACY_DATA.md wording.

## Decisions from Isa
- Scan model APPROVED (gemini-3.5-flash-lite for photo, pipeline, label).
- Unsent saves after expired session: keep, send after sign in; clear only for a different account. Same for deliberate sign out.
- Row 28 stays BUILT. Overrides 1 to 7 stand.

## Open work (row 31)
1. Round 728 (in progress): build edit-then-409 fix per OFFLINE_EDIT_409_DESIGN.md. Self 409 after a lost answer.
2. Keychain read that fails once reads as no answers, so next save overwrites good ones.
3. Later: reads outside hooks.ts (gymRange, energyRange, gymSchedule, aiBrain). Saved value of right type but unknown still accepted.
4. Server rejecting a token Clerk accepts never ends the session (401 path). Launch gate trusts local completed flag over server. Onboarding user becomes signedIn after refresh.
5. Link to running app that arrives before gate answers may open its screen while unknown (untested). Protected screens have no guard for links to a running app. Strava return has no screen while running.
6. Owner check: sign in on device with real Clerk, revoked session, return after 30 min in airplane mode.
7. Found in 727, not fixed: first edit answered by unreadable 2xx or late 5xx is not queued; failed fetch after 409 drops the edit (round 728 fixes); held edits lost on restart after real conflict; sending twice may run server learning twice.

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
- Onboarding answers bound to the account that gave them. Corrupt lume.onboarding reads as no answers; value ignored, not deleted; launch gate not hung by it.
- Null token does not end session; only a server 401 does (rounds 722, 723). SIGNED_IN, COLD_START, ONBOARDING_COMPLETED dispatched; machine does not route on them.
- Launch links go to the gate first and may drop the screen they name (725). Links to a running app keep their screen.
- Jev stop and ask suggestions not taken: exit rule not met, and Isa forbids ask.
- Rounds 720 and 726: one-task checkpoints. Flag rule: one follow up per flagged task.
- Round 728: the automatic flag on 727 (checks not run) is answered by running tsc and changed tests in 728.
- Scan-then-sign-out stays blocked. React Compiler on in Jest for app source only.
- Prompts capped at 5 numbered steps and one task, and must state the branch rule.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin (shell defaults to 24). Use jest --ci, never -u. Full Jest after shared changes. LUME_TEST_DATABASE_URL points at lume_test_local on 127.0.0.1. Timezone env: src/__tests__/mocks/timeZoneEnvironment.js (Adelaide). Render tests must be *.render.test.tsx. No fast-check. Never print env values.

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json, storekit/. Existing migrations never edited.

## Next
Round 728: build edit-then-409 fix with failing test first. Round 729: full Jest and tsc checkpoint, then Keychain read fix (open item 2). Then bug hunt methods continue (Maestro, diff review, verify, read code).