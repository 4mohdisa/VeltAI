# Lume Loop Notes: Phase 4 (round 663)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. No questions: park owner steps in OWNER_CHECKS_phase4.md. Prompts: max 5 numbered steps (loop limit), up to 3 screens of one kind. One follow-up per flagged task. Every prompt says: work only on loop/phase4, no branch or git changes.

## State
BUILT: 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9 (copy), 23 (Maestro and sign in), 31 (soak).
Round 660 checkpoint green: tsc 0 errors, full Jest 382 suites, 2,632 tests pass. Full Go suite: round 642. Simulator not run since before row 23.
Round 661: offline delete queue for synced foods done. Scan food delete still fails on the server (FK).

## Blocked on Isa (do not retry)
- URGENT: scan model shuts down 1 Dec 2026. Approve, set LUME_GEMINI_SCAN_MODEL, run one live scan.
- Keep or clear unsent saves after an expired session (includes queued edits and queued deletes).
- 403 vs 404 for another user's live food.
- Copy: consent, win back, leaving, target weight, paywall terms, retention message, web legal and FAQ, Terms free tier, Summary gym error.
- Apple and RevenueCat: Retention access, sandbox, product IDs, prices. Push and HealthKit device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account, Maestro.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT.
- Pins: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4.
- Design calls in OWNER_CHECKS_phase4.md (queue keys, idempotency, pool size, migrations, privacy wording).
- Deploy backend before app. Apply scan FK migration to hosted DB (after round 663).

## Open work (row 31 unless noted)
- Round 663: scan_sessions.food_log_id ON DELETE SET NULL migration plus Go test (in progress).
- Next: midnight redraw; property based tests on queue logic; refresh no replay; yesterday's refused workout in streak; gym/session.tsx:655 replace stacks tabs; already_checked_in not tied to date; effort not in queue; lost reply shows workout twice; queued create replayed after another device edit takes newer version.
- Weekly macros read server list directly: a queued delete still counts until sent.
- Discarding a scan made this session offline does not queue the server row delete; discarding a server scan sends DELETE twice online.
- Edit failing with a 5xx is still dropped with no message (existing test expects this).
- Server 4xx on the scan confirm drops unsent changes; scan confirm has no version check.
- Sheet on a row with no version yet saves with whatever version the row has then.
- Scan review rename sheet not version pinned.
- 25: gym and recipes no version check; label scan drops fibre, treats ml as g; deleted queued scan leaves review card; in-flight POST after delete.
- 21: Retry-After unread; Retry during limit shows same message; 429 only in release; search with both sources down looks like no results; AU table turns missing macros into 0; OFF values not range checked.
- Other: act warnings in summaryGymStatus test; pull to refresh disables gym button; secrets scanner misses keys; queue.ts console.warn; handleUpgradeRequired ignores paywall result; Retention Apple webhook unsigned; authz table says signed wrongly; getAnomalies and dismissAnomaly call routes the backend lacks.

## Parked (fix only in its row; full list in KNOWN_ISSUES.md)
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
- Rounds 604-661: Save anyway kept as confirm; scan model from LUME_GEMINI_SCAN_MODEL, default stays until Isa approves; 401 first save stays queued; sign out clears queue; 400, 403, 422 not queued; feature_rated ships (names and rating only, opt-in); lost-reply data loss chosen over display bugs; open edit sheet pinned to its opened version.
- Rounds 658, 661: offline edit and delete queues for synced foods chosen over midnight redraw (data loss first).
- Round 662: scan delete FK fix by new migration (ON DELETE SET NULL) before midnight redraw.
- Round 663: loop rejects prompts over 5 steps; prompts use max 5.
- Rounds 630, 641: Jev suggested stop. Not stopped: exit rule not met.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin (shell defaults to 24). Greps go in bash scripts (zsh expands globs). Use jest --ci. LUME_TEST_DATABASE_URL points at lume_test_local on 127.0.0.1. Dev builds hide the 429 message.

## Next
Round 663: scan FK migration and Go test. Then midnight redraw. Then property based tests on queue logic (bug hunt method 2).