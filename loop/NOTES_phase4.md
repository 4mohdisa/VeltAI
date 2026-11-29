# Lume Loop Notes: Phase 4 (round 614)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge.

## Isa checks (not blocking)
OWNER_CHECKS_phase4.md. Key: migrations 20261130000001 and 20261201000001; Go patch pin; LUME_DB_MAX_CONNS; StoreKit scheme; USDA key; Maestro install; App Store prices; notification storage; consent withdrawal; 2 hour soak; light only; hosting and Clerk LUME_ renames; lume:// scheme; web legal.ts and faq.ts promise a free tier.
Scan model: approve, set LUME_GEMINI_SCAN_MODEL, run one live photo scan. gemini-2.5-flash shuts down 1 Dec 2026; replacement gemini-3.5-flash-lite. Launch risk.

## State
BUILT: 1-5, 2.2, 2b-2d, 6, 7, 8, 10-20, 21, 22, 24, 26-28, 30 (20, 26, 27 owner check pending).
PARTIAL: 6b, 9, 23, 25, 31.
DIFFERENT: none.
Checks: round 609 and 611 checkpoints passed (tsc 0, Jest 373 suites, 2,497 tests).
Round 613: quick add 401 queued (option queueExpired in runOrQueue, off by default). Its report left tests unrun; folded into 614.

## Next
Round 614: label scan meal save 401 queued, same option, one screen. Also rerun quickAdd and labelScanRetry render tests and queue tests.
Round 615: checkpoint (tsc, full Jest).
Then: remove queueExpired default-off once every save uses it.
Then 14a open items: feature_rated analytics, don't-ask-again, Ask me switch, npm run feedback.
Loop rules: one step group per prompt, one screen per prompt, up to 5 steps (loop enforces). One follow-up round per partly-done flag. No two closing-check rounds in a row for one task.

## Open work
- 14a: HealthKit not wired (owner device steps). Open: feature_rated analytics, don't-ask-again, Ask me switch, npm run feedback.
- 22: coverage report, state matrix, parity extension, accessibility parked.
- 25: concurrent edits untested; conflict PATCH loses edit; synced edits not queued; in-flight POST lands after delete. Meal 401: quick add queued (613); label scan in 614. logMeal and scan confirms still lose a 401. Successful session refresh does not replay the queue (needs a flush on refresh). Queued toast says 'back online' for expired session.
- 31: successful refresh does not replay; 'Workout saved' shows before server answers; yesterday's refused queued workout stays in streak; server create with no id treated as refused; gym/session.tsx:655 replace may stack tabs; open screens do not redraw at midnight; already_checked_in not tied to a date; stale 'Today' label; effort not stored in queue; unsynced rows sit above server rows; lost reply can show a workout twice until replay; refused exercise on saved workout shows no message on first save; rebuild queued gym rows after restart (hydrateGym).
- Act warnings from store reset at summaryGymStatus.loading.render.test.tsx:139 (parked). Pull to refresh briefly disables gym button. Worker force exit warning: intermittent, untraced.
- Translations: same day sheet strings are English only. queue.ts console.warn stays English (dev log).

## Parked (fix only in its row)
- 21: search 200 with no results when both sources fail; 429 generic error; OFF values not range checked.
- 20: null or {} Gemini output accepted; Claude legacy model; AI_COSTS.md and CONFIG.md limit 40 vs code 20; both docs omit scans from the count.
- 8: win back copy; cancelled plan opens winback; refunded plans show paywall.
- 7: trial copy; Restore during purchase; Subscribe during restore.
- 9: usage sentence; Apple signature unchecked (flag off).
- 19: gym sessions query misleads planner; profile insert repeated on food create.
- 26: seed guard accepts any localhost port; lume_test_local lacks schema_migrations; seed users cannot sign in.
- Food: scan log delete FK; saved food skips checks; food name uncapped; ai.go:401 untested.
- Gym: exercise POST 200 not 201; session PATCH accepts future date and negative duration.
- Goals and recipes: weight_goal, activity_level, source unchecked; recipes random order.
- Integrations: sync caps 50/25; expired token 502. Legal: web lacks push, Sentry, PostHog.
- Push: DELETE after 401; stale tokens. Schedules: meal median across midnight; quiet hours.
- RevenueCat ignores PAUSED, EXTENDED, NON_RENEWING, TEMPORARY.
- Backend: 49 id::text queries; schedule sorts before LIMIT 30; swallowed errors; no long text cap.
- Scan: HEIC and WebP skip bitmap check; corrupt files reach Gemini.
- Security: rate limits untested; redirect test records unfixed behaviour; Apple webhook no signature check.
- Npm: 39 findings left. Migrations: schema test skips columns; no CONCURRENTLY guard.
- Code: hardcoded strings (ProfileAvatarButton, 'Profile and settings'); 243 console lines; two useApi; two near-copy export functions.
- Docs: LUMO_ names in FIRST_RUN_CHECKLIST and DEPLOYMENT_SECURITY; DEPLOY.md never creates /etc/lume; CONFIG.md says Lumo; Dockerfile golang:1.26-bookworm unpinned.
- 22: '+' logs unknown calories as 0; AFCD missing macros become 0.
- 25 (carried): queued foods survive refresh; deleting queued confirmed scan leaves review card; direct scan saves after row removed; label scan local row lacks fibre, ml as grams.

## Blocked on Isa (do not retry)
Migration approvals; integration paging; null context; null byte guard; shared test helper; shared rate limiter; coverage scope; 403 vs 404 (403 kept); RevenueCat header; pool size. Copy: consent, win back, leaving, target weight, paywall terms, retention message, web legal and FAQ wording, Summary gym error wording. Apple and RevenueCat: Retention access, sandbox, product IDs, prices. Push and HealthKit: device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account, Maestro (sign in needs emailed code). Confirm: scan body limit 24 MB; scan model approval (urgent, 1 Dec shutdown); app light only. Dependencies: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4. Throttle ruling: chip and Settings share one limit. GET /api/food/logs must return idempotency key; /api/scan/confirm ignores queue key. Row 26: notification storage; AI consent withdrawn vs never answered. Two workouts a day: rule needed. Offline direct-open Finish cannot save until reconnect. Keep Save anyway? Unsent meals and workouts after an expired session: keep or clear across accounts (asked twice, do not retry).

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json, storekit/. Existing migrations never edited.

## Decisions (never delete)
- Local Postgres and sandbox keys only. Deploys are Isa's.
- English only at launch. es and fr untouched. Parity: es and fr must have no keys missing from en. New strings en only.
- Onboarding: target optional; Continue never disabled; calorie floor 1500 (1200 female).
- 402 opens /onboarding/paywall. Deletion: Clerk first, then rows; Clerk 404 counts as deleted.
- AI consent gated on server; Anthropic only when LLM_PROVIDER=claude.
- Only src/lib/billing/purchases.ts imports RevenueCat. Trial only when store says eligible. No price text in Apple messages.
- Retention flag off. No food, body or workout values in analytics. Analytics and notifications off by default.
- Health: null when not granted. Snapshots by hand, never -u. Rows 16-17: rollback is forward fix only.
- Rate limits only through an existing limiter; none means park.
- Scan body limit 24 MB on scan routes, image 15 MB decoded.
- Unknown food figures show an en dash, never 0.
- Chip prompt recorded when shown. Live AI calls only in row 20, gated by LUME_TEST_LIVE_AI=1, max 30 a day.
- Isa forbids asking; open items are parked.
- Row 27: growth over 100 MB measured from minute 10. 2 hour run is an owner check.
- Soak exit read as row 31 (10 clean rounds).
- Round 574: row 28 closed by time box. Round 577: row 30 closed by time box.
- Round 603: 8 step prompt rejected by loop; loop enforces max 5 steps.
- Round 604: Save anyway kept as a confirm. Offline direct-open finish parked as owner note.
- Round 606: scan model from LUME_GEMINI_SCAN_MODEL; default gemini-2.5-flash stays until Isa approves.
- Round 610: 401 first save kept in queue; sign out clears queue.
- Round 613: quick add 401 queued via runOrQueue queueExpired option (off by default). 500 keeps current queue behaviour; 400, 403, 422 not queued.
- Round 614: label scan uses the same option.

## Gotchas
Jest: full paths or full run, --ci, output redirected, never -u. en.json and detail.tsx fail Prettier at HEAD: never --write. Go TestPG: LUME_TEST_DATABASE_URL on command line only. Use Node 22 (nvm use 22). govulncheck: run from backend/ only. npm ci removes the local expo-modules-jsi patch: reapply before a simulator build. Tests rendering skeletons must mock LoadingSkeleton. No typecheck script: use npx tsc --noEmit. Go fake clock: testing/synctest. backend/.env names missing role lume; Colima on 55432; port 8080 server is stale. Every prompt must say: work only on loop/phase4, never switch, push or merge.