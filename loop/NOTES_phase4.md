# Lume Loop Notes: Phase 4 (round 630)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. No questions: park owner steps in OWNER_CHECKS_phase4.md. Max 5 numbered steps per prompt. Name loop/phase4 in every prompt.

## State
BUILT: 35 of 39. Owner check pending: 20, 26, 27.
PARTIAL: 9 (blocked on copy), 23 (Maestro and sign in), 31 (soak).
DIFFERENT: 30 (docs). Step 3 (CONFIG.md and AI_COSTS.md limit 40 vs code 20) parked round 629.
Row 21: 429 message done round 629. Full Jest checkpoint is round 630.

## Blocked on Isa (do not retry)
- Unsent saves after expired session: keep or clear across accounts.
- Integration paging; null context; null byte guard; shared test helper and rate limiter; coverage scope; 403 vs 404 (403 kept); RevenueCat header; pool size.
- Copy: consent, win back, leaving, target weight, paywall terms, retention message, web legal and FAQ, in-app Terms free tier, Summary gym error.
- Apple and RevenueCat: Retention access, sandbox, product IDs, prices. Push and HealthKit: device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account, Maestro.
- Confirm: scan body 24 MB; scan model; app light only.
- Dependency pins: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4.
- Throttle shares one limit; GET /api/food/logs idempotency key; /api/scan/confirm ignores queue key; queue 401 for logMeal and scan confirm.
- Row 26: notification storage; AI consent withdrawn vs never answered; two workouts a day; offline direct-open Finish; Keep Save anyway.
- Isa checks: migrations 20261130000001, 20261201000001; Go patch pin; LUME_DB_MAX_CONNS; StoreKit scheme; USDA key; Maestro; prices; hosting and Clerk LUME_ renames; lume:// scheme; privacy wording for 21 events, then redeploy web policy; ROUTE_COVERAGE.md tracked or not.
- URGENT: scan model default shuts down 1 Dec 2026. Approve, set LUME_GEMINI_SCAN_MODEL, run one live scan.
- Deploy backend before app (feature_rated and food version field).

## Open work (fix only in its row)
- 25 queue: synced-food offline edits; held edits lost on restart; rows without version; 409 after server delete; gym and recipes no version check; in-flight POST after delete; queued toasts say back online on expired session; deleted queued scan leaves review card; direct scan removed mid run saves; pipeline scan past day sends today; label scan drops fibre and treats ml as g; new Food log final 401 lost.
- 31: successful refresh no replay; yesterday's refused workout in streak; gym/session.tsx:655 replace stacks tabs; open screens do not redraw at midnight; already_checked_in not tied to a date; effort not in queue; lost reply shows workout twice; rebuild queued gym rows after restart.
- 21: Retry-After unread; Retry during limit shows same message; dev falls back to local catalogue so 429 shows only in release; search with both sources down looks like no results; AU table turns missing macros into 0; OFF values not range checked.
- Other: act warnings at summaryGymStatus.loading.render.test.tsx:139; pull to refresh disables gym button; worker exit warning intermittent; same-day sheet strings English only; queue.ts console.warn; secrets scanner misses keys and skips unreadable files; stale free scan comments in label-scan.tsx and scanSeam.test.ts; handleUpgradeRequired ignores paywall result (row 6b); Retention Apple webhook has no signature check; authz table wrongly says signed; getAnomalies and dismissAnomaly call routes backend lacks.

## Parked (fix only in its row)
- 20: null or {} Gemini output accepted; Claude legacy model; CONFIG.md and AI_COSTS.md limit 40 vs code 20 (row 30 step 3).
- 8: win back copy; cancelled plan opens winback; refunded plans show paywall.
- 7: trial copy; Restore during purchase; Subscribe during restore.
- 9: usage sentence; Apple signature unchecked (flag off).
- 14a: exception after save shows error and retry counts twice; FeatureRatingForm can double send; Ask me switch, don't ask again, npm run feedback.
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
- Docs: LUMO_ names in FIRST_RUN_CHECKLIST and DEPLOYMENT_SECURITY; Dockerfile golang:1.26-bookworm unpinned.

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json, storekit/. Existing migrations never edited.

## Decisions (never delete)
- Local Postgres and sandbox keys only. Deploys are Isa's.
- English only at launch. es and fr untouched. Parity: es and fr must have no keys missing from en. New strings en only.
- Onboarding: target optional; calorie floor 1500 (1200 female).
- 402 opens /onboarding/paywall. Deletion: Clerk first, then rows; Clerk 404 counts as deleted.
- AI consent gated on server; Anthropic only when LLM_PROVIDER=claude.
- Only src/lib/billing/purchases.ts imports RevenueCat. Trial only when store says eligible. No price text in Apple messages.
- Retention flag off. No food, body or workout values in analytics. Analytics and notifications off by default.
- Health: null when not granted. Snapshots by hand, never -u. Rows 16-17: rollback is forward fix only.
- Scan body limit 24 MB on scan routes, image 15 MB decoded. Unknown food figures show an en dash, never 0.
- Live AI calls only in row 20, gated by LUME_TEST_LIVE_AI=1, max 30 a day.
- Isa forbids asking; open items are parked.
- Row 27: growth over 100 MB measured from minute 10. 2 hour run is an owner check.
- Soak exit read as row 31 (10 clean rounds).
- Round 604: Save anyway kept as a confirm. Round 606: scan model from LUME_GEMINI_SCAN_MODEL; default stays until Isa approves.
- Round 610: 401 first save kept in queue; sign out clears queue. Round 613-614: queueExpired off by default; 400, 403, 422 not queued.
- Round 615: feature_rated shipped (names and rating only, opt-in). Round 620: 14a BUILT by time box. Round 621: 6b BUILT.
- Round 627-628: Row 30 steps 1 and 2 done (ROUTE_COVERAGE.md regenerated, 103 routes).
- Round 629: Row 30 step 3 parked; Row 21 429 fix done; loop moved on (override 6).
- Round 630: full Jest and tsc as the one allowed follow-up for Row 21 (override 6).