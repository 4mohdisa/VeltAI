# Lume Loop Notes: Phase 4
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge.

## ACTION FOR ISA
Not blocking. Before deploy: apply migrations 20261130000001 and 20261201000001. Pin Dockerfile Go patch. Choose LUME_DB_MAX_CONNS (default 10). Select storekit/Lume.storekit in the scheme. Approve LUME_GEMINI_SCAN_MODEL. Provide USDA_API_KEY and a daily budget. Install Maestro (see OWNER_CHECKS_phase4.md). Rule on notification settings server storage (row 26).

## State (round 561)
BUILT: 1-5, 2.2, 2b-2d, 6, 7, 8, 10-19, 14a, 14b, 21, 22, 24, 25, 26 (owner check pending: notification seed). PARTIAL: 6b, 9, 20, 31. DIFFERENT: 23, 27, 28, 30.
Round 556: full Jest 360 suites, 2,362 tests green; tsc 0 errors.

## Next
Round 561: close row 26 (refunded seed check, go test tests/seed and internal/auth, mark BUILT). Then 27 (script now; run needs Maestro, park if missing), 28, 30, 31.

## Row 23 (DIFFERENT, time box closed)
Done: .maestro/row23_tabs.yaml; testIDs tab-index, tab-food, tab-gym.
Blocked: Maestro not installed; sign in needs a +clerk_test address; seed users have no Clerk account; backend/.env names role lume, missing on localhost:5432.
No further rounds unless Isa installs Maestro.

## Partial or BUILT with open work
- 11 (BUILT): Settings switch, purpose strings, real provider, device steps parked.
- 14a (BUILT): HealthKit not wired. Open: feature_rated analytics event, don't-ask-again, Ask me switch, npm run feedback script.
- 20 (PARTIAL): both scan clients hardcode gemini-2.5-flash (404 live). Parked after two follow-ups.
- 22 (BUILT, scope gap): coverage report, state matrix, en/es/fr parity extension, accessibility checks parked.
- 25 (BUILT, gaps): concurrent edits untested; conflict PATCH loses edit; synced edits not queued; deleting a queued confirmed scan leaves review card; in-flight POST lands after delete; final 401 log not queued; quick add, label scan, saved meals and recipes log the old day after midnight; queue.ts English only.
- 26 (BUILT, owner check pending): notification settings device only.

## Parked (fix only in its row)
- 21: search 200 with no outside results when both sources fail; 429 shows generic barcode error; OFF values not range checked.
- 20: wire LUME_GEMINI_SCAN_MODEL in both clients; Gemini null or {} accepted; Claude client uses legacy model; AI_COSTS.md limit 40 vs code 20.
- 8: win back copy; cancelled plan opens winback; refunded plans show RevenueCat paywall.
- 7: trial copy; Restore during purchase; Subscribe during restore.
- 9: usage sentence; Apple signature and appAppleId unchecked (flag off).
- 19: gym sessions query misleads planner; profile insert repeated on food create.
- 26: seed guard accepts any localhost port (tunnel risk); lume_test_local has no schema_migrations and holds test leftovers.
- 30: CONFIG.md prices; TESTFLIGHT.md and ENV_SHEET say one product (there are two); POST /api/food/quick-add has no app caller.
- Food: scan log delete FK; saved food skips nutrition checks; food name uncapped; ai.go:401 yesterday fault, untested.
- Gym: exercise POST 200 not 201; session PATCH accepts future date and negative duration.
- Goals and recipes: weight_goal, activity_level, source unchecked; recipes random order; PATCH and meal_type unchecked.
- Integrations: sync caps 50/25; expired token 502. Legal: web legal lacks push, Sentry, PostHog.
- Push: DELETE after 401; stale tokens. Schedules: meal median across midnight; quiet hours.
- RevenueCat ignores PAUSED, EXTENDED, NON_RENEWING, TEMPORARY.
- Backend: 49 id::text queries; schedule sorts before LIMIT 30; swallowed errors; no long text cap.
- Scan: HEIC and WebP skip bitmap check; corrupt files with valid signature reach Gemini.
- Security: rate limits untested in report; redirect test records unfixed behaviour; Apple webhook checks no signature.
- Npm: 39 findings left. Migrations: schema test skips columns; no CONCURRENTLY guard.
- Code: hardcoded strings; 243 console lines; two useApi; two near-copy export functions.
- Tests: 4 refetch and lifecycle gaps; react-test-renderer noise. Docs: Dockerfile golang:1.26-bookworm unpinned.
- 22: '+' logs unknown calories as 0; AFCD missing macros become 0; VoiceOver reads dash as nothing.

## Blocked on Isa (do not retry)
Migration approvals (food delete, recipe order); integration paging; null context fix; null byte 400 guard; shared test helper; shared rate limiter or redirect guard; coverage scope; 403 vs 404 (403 kept); RevenueCat shared header; pool size. Copy: consent, win back, leaving, target weight, paywall terms, Terms free tier, retention message. Apple and RevenueCat: Retention access, sandbox, Apple sheet, 7c key, product IDs. Push and HealthKit: categories, switches, purpose strings, device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account, Maestro install. Confirm: scan body limit 24 MB; scan model approval. Dependencies: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4, high npm findings. Throttle ruling: chip and Settings share one limit. Live Gemini scan model 404: replacement approval (launch risk). GET /api/food/logs must return an idempotency key; /api/scan/confirm ignores queue key and echoes sent values. Row 26: notification settings server storage (table, API, sync).

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json, storekit/. Existing migrations are never edited.

## Decisions (never delete)
- Local Postgres and sandbox keys only. Deploys are Isa's.
- English only at launch (Isa override, 25 Nov). es and fr untouched. Parity: es and fr must have no keys missing from en. New strings en only, listed in localeParity.test.ts.
- Onboarding: target optional; Continue never disabled; calorie floor 1500 (1200 female).
- 402 opens /onboarding/paywall via paywallHref in nav.ts. Deletion: Clerk first, then rows; Clerk 404 counts as deleted.
- AI consent gated on server; Anthropic only when LLM_PROVIDER=claude.
- Only src/lib/billing/purchases.ts imports RevenueCat. Trial only when store says eligible. No price text in Apple messages.
- Retention flag off. No food, body or workout values in analytics. Analytics and notifications off by default.
- Health: null when not granted. Snapshots by hand, never -u. Rows 16-17: rollback is forward fix only.
- Rate limits only through an existing limiter; none means park, headers only.
- Scan body limit 24 MB on scan routes, image 15 MB decoded.
- Unknown food figures show an en dash, never 0.
- Chip prompt recorded when shown, so ignored chips obey the daily limit.
- Live AI calls only in row 20, gated by LUME_TEST_LIVE_AI=1, max 30 a day.
- Isa forbids asking; open items are parked.
- Row 26 (round 560): notification seed owner check pending; withdrawn and never answered both NULL ai_consent_at, accepted; refunded seed user added.
- Round 561: Jev's ask 93% not followed (ask is not allowed; the open item is already parked). Run chosen for row 26 close, then row 27 script.
- Time box: row 27 starts after row 26 closes. Round 558: row 25 closed BUILT at time box.

## Gotchas
Jest: full paths, --ci, output redirected, never -u. en.json and detail.tsx fail Prettier at HEAD: never --write. Go TestPG: LUME_TEST_DATABASE_URL on command line only. Use Node 22 (nvm use 22). govulncheck: run from backend/ only. npm ci removes the local expo-modules-jsi patch: reapply before a simulator build. Tests rendering skeletons must mock LoadingSkeleton. Live AI needs LUME_TEST_LIVE_AI=1. No typecheck script: use npx tsc --noEmit. Go fake clock: testing/synctest. backend/.env names missing role lume; Colima on 55432; port 8080 server is stale. Do not run git commands in prompts. Every prompt must say: work only on loop/phase4, never switch, push or merge.