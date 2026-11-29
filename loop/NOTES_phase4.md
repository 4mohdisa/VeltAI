# Lume Loop Notes: Phase 4 (round 670)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. No questions: park owner steps in OWNER_CHECKS_phase4.md. Max 8 numbered steps per prompt (Isa's override). Max 3 screens of one kind. One follow-up per flagged task. Every prompt says: work only on loop/phase4, no branch or git changes.

## State
BUILT: 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9 (copy), 23 (Maestro and sign in), 31 (soak). Row 28 BUILT by time box.
Round 667 checkpoint green: tsc 0, full Jest 384 suites, 2,680 tests. Full Go suite: round 642. Simulator not run since before row 23.
Round 668: swipe away of a session scan deletes its server row once and stops its poller. Full Jest and scanSeam/photoScan render tests NOT run.
Round 669: weekly macros exclude queued deletes and use queued edits (withLocalChanges in hooks.ts). 7 new tests pass. Full Jest not run.
Round 670: checkpoint run (full Jest, scanSeam, photoScan render, weekly macros tests).

## Blocked on Isa (do not retry)
- URGENT: scan model shuts down 1 Dec 2026. Approve, set LUME_GEMINI_SCAN_MODEL, run one live scan.
- Apply 20261201000002 to hosted Supabase (until then scan food delete returns 500).
- Keep or clear unsent saves after an expired session (includes queued edits and deletes).
- 403 vs 404 for another user's live food.
- Copy: consent, win back, leaving, target weight, paywall terms, retention message, web legal and FAQ, Terms free tier, Summary gym error.
- Apple and RevenueCat: Retention access, sandbox, product IDs, prices. Push and HealthKit device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account, Maestro.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT.
- Pins: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4.
- Design calls in OWNER_CHECKS_phase4.md (queue keys, idempotency, pool size, migrations, privacy wording).
- Deploy backend before app.

## Open work (row 31 unless noted)
- Checkpoint (round 670) first.
- Then midnight redraw of the food day.
- Then property based tests on queue logic (bug hunt method 2).
- Scan removed before answer: fallbackSyncScan still saves the food when the scan answers (needs scanSeam and photoScan tests; covered by checkpoint).
- Scan pollers keep running after sign out.
- Swiped scan sends no discard signal for calibration.
- Refresh no replay; yesterday's refused workout in streak; gym/session.tsx:655 replace stacks tabs; already_checked_in not tied to date; effort not in queue; lost reply shows workout twice; queued create replayed after another device edit takes newer version.
- Scan confirm has no version check; server 4xx on confirm drops unsent changes; sheet on a row with no version saves with the current version; scan review rename sheet not version pinned.
- Scan removed before answer: sign out sends its delete under the new session; discard sends no calibration signal; refresh shows server row beside local one; app closed before answer brings row back.
- Weekly totals count scans under review (ready or failed); day totals do not. Weekly totals do not reload on food change while open. Meal reminder times (notifications/daily.ts) ignore queued changes.
- 25: gym and recipes no version check; label scan drops fibre and treats ml as g; deleted queued scan leaves review card; in-flight POST after delete.
- 21: Retry-After unread; Retry during limit shows same message; 429 only in release; search with both sources down looks like no results; AU table turns missing macros into 0; OFF values not range checked.
- Other: act warnings in summaryGymStatus test; pull to refresh disables gym button; secrets scanner misses keys; queue.ts console.warn; handleUpgradeRequired ignores paywall result; Retention Apple webhook unsigned; authz table says signed wrongly; getAnomalies and dismissAnomaly call routes the backend lacks; 53 console output blocks in Jest run (not failures, not chased).

## Parked (fix only in its row; full list in KNOWN_ISSUES.md)
- 17/30: backend/MIGRATIONS.md does not list 20260719000001, 20260911000001, 20261130000001.
- 25: scan confirm final 401 not queued; Food tab second refresh loss (needs Isa).
- 30: LUMO_ names in 11 older docs; Dockerfile golang unpinned; stale free tier lines in LANDING_REDESIGN 355 and LEGAL_BRIEF 170.
- 20: null or {} Gemini output accepted; Claude legacy model; scan cost unmeasured; failed scans not counted in cap; stale quota comments in scan.go; cap can overshoot in parallel.
- 7, 8, 9, 14a, 19, 26: copy and edge cases.
- Food, gym, goals, integrations, push, RevenueCat PAUSED/EXTENDED/NON_RENEWING/TEMPORARY, 49 id::text queries, schedule sort before LIMIT 30, scan HEIC/WebP bitmap check, rate limits untested, 39 npm findings, no CONCURRENTLY guard, hardcoded strings, 243 console lines, two useApi, two near-copy export functions.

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
- Rounds 604-662: Save anyway kept as confirm; scan model from LUME_GEMINI_SCAN_MODEL; 401 first save stays queued; sign out clears queue; 400, 403, 422 not queued; feature_rated ships (names and rating only, opt-in); lost-reply data loss chosen over display bugs; open edit sheet pinned to its opened version; scan delete FK fix by ON DELETE SET NULL migration.
- Rounds 658, 661: offline edit and delete queues for synced foods chosen over midnight redraw (data loss first).
- Round 663: loop rejects prompts over 5 steps; now 8 (Isa override 26 Nov).
- Round 665: discarded scan delete chosen over weekly macros (data loss before display).
- Round 666: pending scan delete chosen over weekly macros (server row returns on refresh).
- Round 667: checkpoint kept over Jev's swipe-away pick. Reason: loop flag requires full tsc and Jest before more work.
- Round 668: swipe-away fix done (data loss before display).
- Round 669: swipe-away full Jest flagged twice; parked under Blocked. Weekly macros chosen next (no dependence on scanSeam or photoScan tests).
- Round 670: auto flag on 669 (full Jest not run) is the one follow-up; checkpoint run now. Midnight redraw and queue property tests wait for a green base.
- Rounds 630, 641: Jev suggested stop. Not stopped: exit rule not met.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin (shell defaults to 24). Greps go in bash scripts (zsh expands globs). Use jest --ci. LUME_TEST_DATABASE_URL is unset; local value points at lume_test_local on 127.0.0.1. Dev builds hide the 429 message. Use a new food id per test where saves are remembered.

## Next
Round 670: checkpoint (full Jest, tsc, scanSeam, photoScan render, weekly macros). Then midnight redraw. Then property based tests on queue logic.