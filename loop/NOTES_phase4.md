# Lume Loop Notes: Phase 4 (round 644)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. No questions: park owner steps in OWNER_CHECKS_phase4.md. Prompts: max 5 numbered steps (loop rule), up to 3 screens of one kind.

## State
BUILT: 36 of 39.
Owner check pending: 20, 26, 27.
PARTIAL: 9 (copy), 23 (Maestro and sign in), 31 (soak).
Last full Jest: round 637 checkpoint, 377 suites, 2,550 tests passed. tsc 0 errors (round 643). Go full suite: checkpoint in round 642. Simulator not run since before row 23.
Round 643 done: expired-session toast on quick add and label scan (clean).

## Blocked on Isa (do not retry)
- URGENT: scan model shuts down 1 Dec 2026. Approve, set LUME_GEMINI_SCAN_MODEL, run one live scan.
- Keep or clear unsent saves after expired session.
- Copy: consent, win back, leaving, target weight, paywall terms, retention message, web legal and FAQ, Terms free tier, Summary gym error.
- Apple and RevenueCat: Retention access, sandbox, product IDs, prices. Push and HealthKit: device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account, Maestro.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT.
- Dependency pins: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4.
- Design calls in OWNER_CHECKS_phase4.md (queue keys, idempotency, 403 vs 404, pool size, migrations, privacy wording).
- Deploy backend before app.

## Open work (fix only in its row)
- 25 queue: synced-food offline edits; held edits lost on restart; rows without version; 409 after server delete; gym and recipes no version check; in-flight POST after delete; deleted queued scan leaves review card; label scan drops fibre, treats ml as g.
- 31: refresh no replay; yesterday's refused workout in streak; gym/session.tsx:655 replace stacks tabs; screens do not redraw at midnight; already_checked_in not tied to date; effort not in queue; lost reply shows workout twice. Round 644: Food tab log final 401 queued (in progress).
- 21: Retry-After unread; Retry during limit same message; 429 only in release; search with both sources down looks like no results; AU table turns missing macros into 0; OFF values not range checked.
- Other: act warnings summaryGymStatus test; pull to refresh disables gym button; secrets scanner misses keys; queue.ts console.warn; handleUpgradeRequired ignores paywall result; Retention Apple webhook no signature check; authz table says signed wrongly; getAnomalies and dismissAnomaly call routes backend lacks.

## Parked (fix only in its row)
- 30: LUMO_ names in 11 older docs. Dockerfile golang:1.26-bookworm unpinned. Stale free tier lines in LANDING_REDESIGN.md 355 and LEGAL_BRIEF.md 170.
- 20: null or {} Gemini output accepted; Claude legacy model; scan cost unmeasured; failed scans not counted against cap; stale 'free quota' comments in scan.go; cap can overshoot in parallel.
- 8: win back copy; cancelled plan opens winback; refunded plans show paywall.
- 7: trial copy; Restore during purchase; Subscribe during restore.
- 9: usage sentence; Apple signature unchecked (flag off).
- 14a: error and retry double count; FeatureRatingForm double send; Ask me switch, don't ask again, npm run feedback.
- 19: gym sessions query misleads planner; profile insert repeated on food create.
- 26: seed guard accepts any localhost port; seed users cannot sign in.
- Food: scan log delete FK; saved food skips checks; food name uncapped.
- Gym: exercise POST 200 not 201; session PATCH accepts future date and negative duration.
- Goals and recipes: weight_goal, activity_level, source unchecked.
- Integrations: sync caps 50/25; expired token 502. Legal: web lacks push, Sentry, PostHog.
- Push: DELETE after 401; stale tokens. Schedules: quiet hours.
- RevenueCat ignores PAUSED, EXTENDED, NON_RENEWING, TEMPORARY.
- Backend: 49 id::text queries; schedule sorts before LIMIT 30; swallowed errors.
- Scan: HEIC and WebP skip bitmap check; corrupt files reach Gemini.
- Security: rate limits untested. Npm: 39 findings left. Migrations: no CONCURRENTLY guard.
- Code: hardcoded strings; 243 console lines; two useApi; two near-copy export functions.

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json, storekit/. Existing migrations never edited.

## Decisions (never delete)
- Local Postgres and sandbox keys only. Deploys are Isa's.
- English only at launch. es and fr untouched. Parity: es and fr have no keys missing from en. New strings en only.
- Onboarding: target optional; calorie floor 1500 (1200 female).
- 402 opens /onboarding/paywall. Deletion: Clerk first, then rows; Clerk 404 counts as deleted.
- AI consent gated on server; Anthropic only when LLM_PROVIDER=claude.
- Only src/lib/billing/purchases.ts imports RevenueCat. Trial only when store says eligible. No price text in Apple messages.
- Retention flag off. No food, body or workout values in analytics. Analytics and notifications off by default.
- Health null when not granted. Snapshots by hand, never -u. Rows 16-17: rollback is forward fix only.
- Scan body 24 MB on scan routes, image 15 MB decoded. Unknown food figures show en dash, never 0.
- Live AI calls only in row 20, gated by LUME_TEST_LIVE_AI=1, max 30 a day.
- Row 27: growth over 100 MB measured from minute 10. 2 hour run is an owner check.
- Soak exit read as row 31 (10 clean rounds).
- Round 604-643: Save anyway kept as confirm; scan model from LUME_GEMINI_SCAN_MODEL, default stays until Isa approves; 401 first save stays in queue; sign out clears queue; queueExpired became onExpired callback with shared helper src/lib/auth/sessionExpiredToast.ts; 400, 403, 422 not queued; feature_rated ships (names and rating only, opt-in). README deploy uses migrate.sh. DECISIONS.md title fixed to Lume, old title kept as superseded.
- Round 630, 641: Jev suggested stop (53%, then 38%). Not stopped: exit rule not met.
- Round 644: picked Food tab final 401 queue loss (real data loss) over midnight redraw. Simulator not run (row 23 only).

## Next
Row 31 round 645: check the round 644 result. If clean, bug hunt method 2 (property based tests on queue logic) or the midnight redraw item.