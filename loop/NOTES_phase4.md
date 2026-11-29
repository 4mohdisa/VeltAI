# Lume Loop Notes: Phase 4 (round 678)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. No questions: park owner steps in OWNER_CHECKS_phase4.md. Prompts have at most 5 numbered steps (loop rule; brief allows 8). One follow-up per flagged task. Every prompt says: work only on loop/phase4, no branch or git changes.

## State
BUILT: 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9 (copy), 23 (Maestro and sign in), 31 (soak). Row 28 BUILT by time box.
Round 670 checkpoint green: tsc 0, full Jest 386 suites, 2,695 tests. Full Go suite: round 642. Simulator not run since before row 23.
Round 677: scan removed before answer fixed (no save, no AI call when removed). Tests: 10 of 10 in scanDirectRemoved.test.ts. Scan related suites not yet run together.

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
- Round 678 (now): tsc, scan suites, full Jest checkpoint.
- Then weekly totals: reload on food change while open; queued deletes still counted.
- Then stop scan pollers at sign out; swiped scan sends no discard signal (decided: no discard, calibration only).
- Then midnight redraw of the food day.
- Then property based tests on queue logic.
- Lost reply on an add counts twice until replay (day view lacks queue key). Add sent during week load can be missing. Add on first try, not yet queued, is missing from week.
- Scan pollers keep running after sign out. Swiping away a failed scan leaves its server row.
- Scan removed, pipeline times out but server took it: row unknown to app. Removed scan refused by paywall or limit still shows that message.
- Refresh no replay; yesterday's refused workout in streak; gym/session.tsx:655 replace stacks tabs; already_checked_in not tied to date; effort not in queue; lost reply shows workout twice; queued create replayed after another device edit takes newer version.
- Scan confirm has no version check; server 4xx on confirm drops unsent changes; sheet on a row with no version saves with current version; scan review rename sheet not version pinned.
- Meal reminder times (notifications/daily.ts) ignore queued changes and the review rule.
- 25: gym and recipes no version check; label scan drops fibre and treats ml as g; deleted queued scan leaves review card; in-flight POST after delete.
- 21: Retry-After unread; Retry during limit shows same message; 429 only in release; search with both sources down looks like no results; AU table turns missing macros into 0; OFF values not range checked.
- Other: act warnings in summaryGymStatus test; pull to refresh disables gym button; secrets scanner misses keys; queue.ts console.warn; handleUpgradeRequired ignores paywall result; Retention Apple webhook unsigned; authz table says signed wrongly; getAnomalies and dismissAnomaly call routes the backend lacks; 53 console output blocks in Jest (not failures).

## Parked (fix only in its row; full list in KNOWN_ISSUES.md)
- 17/30: backend/MIGRATIONS.md does not list 20260719000001, 20260911000001, 20261130000001.
- 25: scan confirm final 401 not queued; Food tab second refresh loss (needs Isa).
- 30: LUMO_ names in 11 older docs; Dockerfile golang unpinned; stale free tier lines in LANDING_REDESIGN 355 and LEGAL_BRIEF 170.
- 20: null or {} Gemini output accepted; Claude legacy model; scan cost unmeasured; failed scans not counted in cap; stale quota comments in scan.go; cap can overshoot in parallel.
- 7, 8, 9, 14a, 19, 26: copy and edge cases.
- Food, gym, goals, integrations, push, RevenueCat PAUSED/EXTENDED/NON_RENEWING/TEMPORARY, 49 id::text queries, schedule sort before LIMIT 30, scan HEIC/WebP check, rate limits untested, 39 npm findings, no CONCURRENTLY guard, hardcoded strings, 243 console lines, two useApi, two near-copy export functions.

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
- Rounds 604-669: queue and scan decisions as in KNOWN_ISSUES.md (data loss before display; discard delete once; queued edits and deletes for synced foods; scan delete FK fix by ON DELETE SET NULL migration).
- Round 672: weekly macros exclude scans under review.
- Round 673/674: weekly queued adds and confirms counted once each via shared queuedCreates helper.
- Round 675: follow-up checks passed; flag treated as closed.
- Round 676: rewritten as round 677 because the prompt had 7 steps and the loop rejected it.
- Round 677: direct scan removed before answer: no save, no AI call when removed before start; no discard sent (no server row exists for a direct scan).
- Round 678: checkpoint chosen over scan poller fix (report said full Jest not run; checkpoint due at 678).
- Rounds 630, 641: Jev suggested stop. Not stopped: exit rule not met.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin (shell defaults to 24). Greps go in bash scripts. Use jest --ci. LUME_TEST_DATABASE_URL is unset; local value points at lume_test_local on 127.0.0.1. Dev builds hide the 429 message. Use a new food id per test where saves are remembered.

## Next
Round 678: tsc, scan suites, full Jest checkpoint. Then weekly reload, scan poller stop at sign out, midnight redraw, queue property tests.