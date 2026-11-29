# Lume Loop Notes: Phase 4 (round 624)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. No questions to Isa: park owner steps in OWNER_CHECKS_phase4.md. Prompts: max 5 numbered steps. Every prompt says: work only on loop/phase4, never switch, push or merge.

## Isa checks (not blocking)
Migrations 20261130000001, 20261201000001; Go patch pin; LUME_DB_MAX_CONNS; StoreKit scheme; USDA key; Maestro install; App Store prices; notification storage; consent withdrawal; 2 hour soak; light only; hosting and Clerk LUME_ renames; lume:// scheme; web legal.ts and faq.ts and in-app Terms promise a free tier.
Privacy: approve 21 events and ratings wording, then redeploy web policy.
Scan model (URGENT): approve, set LUME_GEMINI_SCAN_MODEL, run one live scan. gemini-2.5-flash shuts down 1 Dec 2026.
Deploy backend before app (feature_rated and food version field; old backend rejects batches).

## State
BUILT: 1-8, 2.2, 2b-2d, 6, 6b, 7, 8, 10-14a, 14b, 15-19, 21, 22, 24, 26, 28-31 (20, 26, 27 owner check pending).
PARTIAL: 9 (blocked on copy), 23, 25 (code done, round 624 closes checks), 31. DIFFERENT: 30 (verify in PHASE4_ROWS.md).

## Blocked on Isa (do not retry)
- Unsent meals and workouts after expired session: keep or clear across accounts.
- Integration paging; null context; null byte guard; shared test helper; shared rate limiter; coverage scope; 403 vs 404 (403 kept); RevenueCat header; pool size.
- Copy: consent, win back, leaving (row 9), target weight, paywall terms, retention message, web legal and FAQ wording, in-app Terms free tier, Summary gym error.
- Apple and RevenueCat: Retention access, sandbox, product IDs, prices. Push and HealthKit: device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account, Maestro.
- Confirm: scan body limit 24 MB; scan model; app light only.
- Dependencies: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4.
- Throttle: chip and Settings share one limit. GET /api/food/logs must return idempotency key; /api/scan/confirm ignores queue key.
- Row 26: notification storage; AI consent withdrawn vs never answered; two workouts a day rule; offline direct-open Finish; Keep Save anyway.
- Queue 401 for logMeal and scan confirm.

## Open work
- 14a parked: Ask me switch, don't ask again, npm run feedback. HealthKit not wired (device steps).
- 22 parked: coverage report, state matrix, parity extension, accessibility.
- 25 (after code): gym sessions and recipes have no version check (no screen calls updateSession); rows with no version still overwrite; open edit sheet is overwritten by a refetch from another device; retry failing for another reason drops held edit at refresh; held edits lost on restart; 409 after server delete loses edit at refetch; synced edits not queued; in-flight POST lands after delete; queued toasts say back online on expired session.
- 31: successful refresh no replay; yesterday's refused queued workout stays in streak; gym/session.tsx:655 replace may stack tabs; open screens do not redraw at midnight; already_checked_in not tied to a date; effort not stored in queue; lost reply can show workout twice; rebuild queued gym rows after restart.
- Other: act warnings at summaryGymStatus.loading.render.test.tsx:139; pull to refresh disables gym button; worker exit warning intermittent; same-day sheet strings English only; queue.ts console.warn English; secrets scanner misses some keys and skips unreadable files; stale free scan comments in label-scan.tsx and scanSeam.test.ts.
- handleUpgradeRequired ignores RevenueCat paywall result (row 6b).

## Parked (fix only in its row)
- 21: search 200 with no results when both sources fail; 429 generic error; OFF values not range checked.
- 20: null or {} Gemini output accepted; Claude legacy model; AI_COSTS.md and CONFIG.md limit 40 vs code 20.
- 8: win back copy; cancelled plan opens winback; refunded plans show paywall.
- 7: trial copy; Restore during purchase; Subscribe during restore.
- 9: usage sentence; Apple signature unchecked (flag off).
- 14a: exception after save would show error and retry would count twice; FeatureRatingForm can double send.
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
- Security: rate limits untested; Apple webhook no signature check.
- Npm: 39 findings left. Migrations: no CONCURRENTLY guard.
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
- Time box: round 574 row 28, round 577 row 30, round 619 row 14a closed by time box.
- Round 603, 618, 623: prompts with more than 5 steps rejected by loop; max 5 steps.
- Round 604: Save anyway kept as a confirm.
- Round 606: scan model from LUME_GEMINI_SCAN_MODEL; default stays until Isa approves.
- Round 610: 401 first save kept in queue; sign out clears queue.
- Round 613-614: queueExpired option (off by default); 400, 403, 422 not queued.
- Round 615: feature_rated shipped (names and rating only, opt-in).
- Round 620: 14a BUILT by time box. Round 621: 6b BUILT.
- Round 622: checkpoint, no changes.
- Round 623: Row 25 conflict PATCH built (version via xmin, 409 on stale, edit kept on screen). Checks flagged as not run.
- Round 624: one allowed follow-up for Row 25 checks (full Jest, food Postgres tests). After this, Row 25 closes with what is left parked.