# Lume Loop Notes: Phase 4 (round 707)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. No questions: park owner steps in OWNER_CHECKS_phase4.md. One follow-up round per flagged task. Never two closing checks in a row for the same task. Prompts have at most 8 numbered steps and name the branch.

## State
BUILT: 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9 (copy), 23 (Maestro, sign in), 31 (soak). Row 28 BUILT by time box.
Round 705: same account unsent saves kept on expired session and sign out. Tests green.
Round 706: checkpoint green (tsc 0, 404 suites, 2,795 tests). No changes.
Round 707 (now): bug hunt round 1, read mutations.ts and queue.ts for in-flight save loss at sign out. Clean bug hunt rounds so far: 0 of 10.

## Blocked on Isa (do not retry)
- URGENT: scan model shuts down 1 Dec 2026. gemini-3.5-flash-lite approved and set locally. Needs one live scan by Isa.
- Rotate LUME_TEST_GEMINI_API_KEY (printed in a past output). Clear transcript.
- Apply 20261201000002 to hosted Supabase (until then scan food delete returns 500).
- Scan removed, then sign out before its answer. Needs a design call on queue and poller.
- 403 vs 404 for another user's live food.
- Copy: consent, win back, leaving, target weight, paywall terms, retention message, web legal and FAQ, Terms free tier, Summary gym error.
- Apple and RevenueCat: Retention access, sandbox, product IDs, prices. Push and HealthKit device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account, Maestro.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT.
- Pins: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4.
- Design calls in OWNER_CHECKS_phase4.md (queue keys, idempotency, pool size, migrations, privacy wording).
- Privacy: unsent food names stay in Keychain after sign out until that user returns. Check PRIVACY_DATA.md wording.
- Deploy backend before app.

## Decisions from Isa
- Scan model APPROVED (gemini-3.5-flash-lite for photo, pipeline and label scans).
- Unsent saves after expired session: keep and send after sign in; clear only for a different account. Applied to deliberate sign out too.
- Row 28 stays BUILT. Overrides 1 to 7 stand.

## Open work (row 31, in order)
1. Bug hunt rounds until 10 clean rounds in a row, one method per round (read code, Maestro, property tests, diff review, verify).
2. Follow up (one round only): keep a save whose first try is still on the wire at sign out or session end. Pinned by three existing tests.

## Parked (fix only in its row; full list in KNOWN_ISSUES.md)
- Queue and sync: add counted twice until replay; add during week load can go missing; pipeline timeout where server took the scan; late direct scan failure after sign out shows paywall to next account; refresh no replay; gym/session.tsx:655 replace stacks tabs; already_checked_in not tied to date; effort not in queue; queued create replayed after another device edit; scan confirm no version check; server 4xx on confirm drops unsent changes; meal reminders ignore queued changes; gym and recipes no version check; label scan drops fibre and treats ml as g; in-flight POST after delete. Not covered by queue property test: 401, 404, 409, 5xx, app restarts, gym sequences, overlapping in flight steps.
- Sign out: ARCHITECTURE.md says edits to a food already on the server are not queued; they are. Old test titles in expiredSessionFirstSave and quickAddMeal401Queue are out of date. If Clerk sign out fails, entries wait for the next foreground.
- Discard: corrected_count includes discards (protected test); AccuracySummary can list a food as over and underestimated; correction_type not validated; discard signals lost offline; swipe signal not queued.
- Other: Retry-After unread; 429 only in release; search with both sources down looks like no results; AU table missing macros as 0; OFF values not range checked; act warnings; queue.ts console.warn; handleUpgradePaywall ignores result; Retention Apple webhook unsigned; authz table says signed wrongly; getAnomalies and dismissAnomaly routes missing; 53 console blocks in Jest; 243 console lines.
- Midnight: Nutrition past-day meals in 'Meals today'; weekly chart reads week twice at midnight; failed read keeps old error (Food, Nutrition); three date helpers; Summary Macros shows 0 when a past day is selected; muscle focus and gym habits cards not re-read at midnight; GET /api/gym/today sends no date; TodayCard drops burned figure when midnight energy read fails; month read can be sent twice at midnight; workout opened before midnight and finished after saved under the new day; open gym screen keeps yesterday's plan after midnight; Energy headline can call yesterday Today until new read lands.
- This week: until the new read lands after midnight the breakdown can call yesterday Today; a picked bar after midnight has no test.
- Spotted: weekly reload makes 7 requests (14 if today not loaded); no date range on server.
- 17/30: backend/MIGRATIONS.md missing 20260719000001, 20260911000001, 20261130000001.
- 25: scan confirm final 401 not queued; Food tab second refresh loss (needs Isa).
- 30: LUME_ names in 11 older docs; Dockerfile golang unpinned; stale free tier lines in LANDING_REDESIGN 355 and LEGAL_BRIEF 170.
- 20: null or {} Gemini output accepted; Claude legacy model; scan cost unmeasured; failed scans not counted in cap.
- 7, 8, 9, 14a, 19, 26: copy and edge cases.
- Food, gym, goals, integrations, push, RevenueCat PAUSED/EXTENDED/NON_RENEWING/TEMPORARY, 49 id::text queries, schedule sort before LIMIT 30, scan HEIC/WebP check, rate limits untested, 39 npm findings, no CONCURRENTLY guard, hardcoded strings, two useApi, two near-copy export functions.

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json, storekit/. Existing migrations are never edited.

## Decisions (never delete)
- Local Postgres and sandbox keys only. Deploys are Isa's.
- English only at launch. es and fr untouched. Parity: es and fr have no keys missing from en. New strings in en only.
- Onboarding: target optional; calorie floor 1500 (1200 female).
- 402 opens /onboarding/paywall. Deletion: Clerk first, then rows; Clerk 404 counts as deleted.
- AI consent gated on server; Anthropic only when LLM_PROVIDER=claude.
- Only src/lib/billing/purchases.ts imports RevenueCat. Trial only when store says eligible. No price text in Apple messages.
- Retention flag off. No food, body or workout values in analytics. Analytics and notifications off by default.
- Health null when not granted. Snapshots by hand, never -u. Rows 16-17: rollback is forward fix only.
- Scan body 24 MB, image 15 MB decoded. Unknown food figures show en dash, never 0.
- Live AI calls only in row 20, gated by LUME_TEST_LIVE_AI=1, max 30 a day.
- Row 27: growth over 100 MB measured from minute 10. 2 hour run is an owner check.
- Soak exit read as row 31 (10 clean rounds).
- Queued adds, confirms, edits and deletes counted via shared queuedCreates helper and withLocalChanges. Weekly macros exclude scans under review.
- Direct scan removal sends no save or discard; poller stops at sign out; discards excluded from confidence mean.
- React Compiler on in Jest for app source only (scripts/jest-transform.js); tests not compiled.
- Hooks take an optional end day because the compiler keeps the first render's default. useToday not re-read mid workout.
- Round 705: queue entries carry an account id; legacy entries without one are dropped on purge (no released users).
- Rounds 630, 641, 687, 704: Jev suggested stop or checkpoint. Not stopped: exit rule not met.
- Scan-then-sign-out stays blocked.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin (shell defaults to 24). Greps in bash scripts. Use jest --ci. LUME_TEST_DATABASE_URL points at lume_test_local on 127.0.0.1. Use a new food id per test where saves are remembered. Narrow runs missed failures: run full Jest after shared changes. A catch can hide errors in a mutation check. Never print env key values. Timezone test env: src/__tests__/mocks/timeZoneEnvironment.js (Adelaide). Mutations file: src/lib/data/mutations.ts.

## Next
Round 707: bug hunt round 1 result. If it finds nothing, count clean (1 of 10). Then round 708: bug hunt round 2 (Maestro or property test method, one method per round), or the on-the-wire save follow-up if the bug hunt finds it is the same bug. Exit rule: 10 clean rounds in a row, all gates green.