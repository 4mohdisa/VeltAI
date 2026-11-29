# Lume Loop Notes: Phase 4
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge.

## ACTION FOR ISA
Not blocking. Before deploy: apply migrations 20261130000001 and 20261201000001; pin Dockerfile Go patch; choose LUME_DB_MAX_CONNS (default 10); select storekit/Lume.storekit in scheme; approve LUME_GEMINI_SCAN_MODEL; provide USDA_API_KEY and daily budget; install Maestro; rule on notification storage and AI consent withdrawal recording (row 26); confirm 100 MB memory limit; run 2 hour soak (OWNER_CHECKS_phase4.md).

## State (round 571)
BUILT: 1-5, 2.2, 2b-2d, 6, 7, 8, 10-19, 14a, 14b, 21, 22, 24, 25, 26 (owner check pending), 27 (owner check pending). PARTIAL: 6b, 9, 20, 31. DIFFERENT: 23, 28, 30.

## Next
Round 571: row 28 step 1 (Summary tab render snapshots, en only). Then the compare script, then 30 (docs), then 31.
One screen per prompt. Do not spend two rounds in a row on closing checks.
Check the Jest worker force exit (log line 6011) only if it recurs in a later full run.

## Row 23 (DIFFERENT, time box closed)
Done: .maestro/row23_tabs.yaml; testIDs tab-index, tab-food, tab-gym.
Blocked: Maestro not installed; sign in needs E2E account (emailed code, no password field); seed users have no Clerk account; backend/.env names missing role lume.

## Row 27 (BUILT, owner check pending)
Done: scripts/soak-watch.mjs with --self-test. .maestro/row27_soak.yaml written, never run.
Open: time one pass once Maestro exists; 2 hour run (owner). Possible leak: router.replace('/(tabs)/gym') above tabs at gym/session.tsx:655 and log-session.tsx:112.

## Partial or open work
- 11 (BUILT): device steps parked.
- 14a (BUILT): HealthKit not wired. Open: feature_rated analytics, don't-ask-again, Ask me switch, npm run feedback.
- 20 (PARTIAL): both scan clients hardcode gemini-2.5-flash (404 live).
- 22 (BUILT, gap): coverage report, state matrix, en/es/fr parity extension, accessibility checks parked.
- 25 (BUILT, gaps): concurrent edits untested; conflict PATCH loses edit; synced edits not queued; in-flight POST lands after delete; quick add, label scan, saved meals, recipes log old day after midnight.
- 26 (BUILT, owner check pending): notification settings device only.

## Parked (fix only in its row)
- 21: search 200 with no results when both sources fail; 429 shows generic error; OFF values not range checked.
- 20: wire LUME_GEMINI_SCAN_MODEL; null or {} Gemini output accepted; Claude client legacy model; AI_COSTS.md limit 40 vs code 20.
- 8: win back copy; cancelled plan opens winback; refunded plans show paywall.
- 7: trial copy; Restore during purchase; Subscribe during restore.
- 9: usage sentence; Apple signature unchecked (flag off).
- 19: gym sessions query misleads planner; profile insert repeated on food create.
- 26: seed guard accepts any localhost port; lume_test_local lacks schema_migrations.
- 28: compare script; other screens; larger text on the rest.
- 30: CONFIG.md prices; TESTFLIGHT.md and ENV_SHEET say one product (there are two); quick-add has no app caller; ProfileAvatarButton 'Profile and settings' hardcoded English.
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
- Code: hardcoded strings; 243 console lines; two useApi; two near-copy export functions.
- Tests: 4 refetch and lifecycle gaps. Docs: Dockerfile golang:1.26-bookworm unpinned.
- 22: '+' logs unknown calories as 0; AFCD missing macros become 0.
- Used through midnight, quick add, label scan, saved meals, recipes log the old day (row 25 gap).

## Blocked on Isa (do not retry)
Migration approvals; integration paging; null context; null byte guard; shared test helper; shared rate limiter; coverage scope; 403 vs 404 (403 kept); RevenueCat header; pool size. Copy: consent, win back, leaving, target weight, paywall terms, retention message. Apple and RevenueCat: Retention access, sandbox, product IDs. Push and HealthKit: device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account, Maestro. Confirm: scan body limit 24 MB; scan model approval. Dependencies: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4. Throttle ruling: chip and Settings share one limit. Live Gemini scan model 404 (launch risk). GET /api/food/logs must return idempotency key; /api/scan/confirm ignores queue key. Row 26: notification storage; AI consent withdrawn vs never answered.

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json, storekit/. Existing migrations are never edited.

## Decisions (never delete)
- Local Postgres and sandbox keys only. Deploys are Isa's.
- English only at launch (Isa override). es and fr untouched. Parity: es and fr must have no keys missing from en. New strings en only.
- Onboarding: target optional; Continue never disabled; calorie floor 1500 (1200 female).
- 402 opens /onboarding/paywall. Deletion: Clerk first, then rows; Clerk 404 counts as deleted.
- AI consent gated on server; Anthropic only when LLM_PROVIDER=claude.
- Only src/lib/billing/purchases.ts imports RevenueCat. Trial only when store says eligible. No price text in Apple messages.
- Retention flag off. No food, body or workout values in analytics. Analytics and notifications off by default.
- Health: null when not granted. Snapshots by hand, never -u. Rows 16-17: rollback is forward fix only.
- Rate limits only through an existing limiter; none means park.
- Scan body limit 24 MB on scan routes, image 15 MB decoded.
- Unknown food figures show an en dash, never 0.
- Chip prompt recorded when shown.
- Live AI calls only in row 20, gated by LUME_TEST_LIVE_AI=1, max 30 a day.
- Isa forbids asking; open items are parked. Jev's suggestion to ask was not followed.
- Row 27: growth over 100 MB measured from minute 10 (working value). 2 hour run is an owner check.
- Soak exit read as row 31 (10 clean rounds).
- Loop limit: one screen or component per prompt (rejected prompt at round 570 asked for more).

## Gotchas
Jest: full paths, --ci, output redirected, never -u. en.json and detail.tsx fail Prettier at HEAD: never --write. Go TestPG: LUME_TEST_DATABASE_URL on command line only. Use Node 22 (nvm use 22). govulncheck: run from backend/ only. npm ci removes the local expo-modules-jsi patch: reapply before a simulator build. Tests rendering skeletons must mock LoadingSkeleton. No typecheck script: use npx tsc --noEmit. Go fake clock: testing/synctest. backend/.env names missing role lume; Colima on 55432; port 8080 server is stale. Every prompt must say: work only on loop/phase4, never switch, push or merge.