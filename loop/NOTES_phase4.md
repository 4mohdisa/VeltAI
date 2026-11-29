# Lume Loop Notes: Phase 4
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge.

## ACTION FOR ISA (read first)
None blocking. Handovers fail: Claude login expired. Run claude auth login or claude setup-token and set CLAUDE_CODE_OAUTH_TOKEN for unattended handovers. The loop continues without them.
OWNER: apply supabase/migrations/20261130000001_feedback_feature_rating.sql to hosted Supabase before deploying the backend (feedback save and read fail without it).
OWNER: expo plugin is enabled in project settings but not installed (claude plugin install expo@claude-plugins-official --scope project) if a later round needs it.

## State (round 502)
BUILT 22 of 39: 1, 2, 2.2, 2b-2d, 3-6, 10-14b, 15-18, 16, 17, 29. Phase 3 rows 6, 13, 14, 15.
PARTIAL: 6b, 7 (round 502: restore purchases step), 8, 9, 31. DIFFERENT: 19-28, 30.
Last checkpoint green: round 500 (Jest 351 suites, 2209 tests; tsc 0 errors).
npm: safe lockfile update done round 496 (39 findings left, 6 high, all need breaking or major moves).

## Parked (fix only in its row)
- Feedback 14a (BUILT, parked): FeatureFeedbackChip not wired after feature use; leaving_reason rows show in export; 'don't ask again' shows the 'try again later' message (no code sets it yet); Settings ratings throttle ruling (Isa).
- Debug: null context; retry drops fields.
- Food: scan log delete FK; portion pref wipes meal type; saved food skips nutrition checks.
- Gym: exercise POST 200 not 201; session PATCH accepts future date and negative duration.
- Goals: weight_goal, activity_level, source unchecked; onboarding skips sex, units.
- Recipes: random UUID order; PATCH, meal_type unchecked.
- Integrations: sync caps 50/25; expired token 502; unknown provider 503.
- Legal: web legal lacks push, Sentry, PostHog.
- Push: DELETE after 401; stale tokens.
- Schedules: meal median across midnight; quiet hours.
- RevenueCat ignores PAUSED, EXTENDED, NON_RENEWING, TEMPORARY.
- Backend: 49 id::text queries; schedule sorts before LIMIT 30; swallowed errors; no long text cap; debug screenshots no type check.
- Scan: failed Gemini call writes scan_sessions row that counts against quota (row 20). Type check reads file signatures only; HEIC and WebP skip bitmap check.
- Security: injection_pg_test baseline photo is 'hello' (415 on /api/scan). Rate limits untested in report.
- Npm: 39 findings left; no expo or clerk downgrades.
- Migrations: schema test skips columns; no CONCURRENTLY guard.
- Code: hardcoded strings; 243 console lines; two useApi; reanimated mock; root JS unlinted.
- Tests: 4 refetch and lifecycle gaps.
- Helpers: 6 copies of signedTokens, seedOwner, wantErrorEnvelope.
- Docs: LUME_TEST_DATABASE_URL.
- Security headers test covers middleware only, not wiring in main().
- Dockerfile golang:1.26-bookworm unpinned: Isa pins at deploy (OWNER_CHECKS_phase4.md).

## Blocked on Isa (do not retry)
Migration approvals (food delete, recipe order); integration paging; null context fix; null byte 400 guard; shared test helper; shared rate limiter or redirect guard; coverage scope; 403 vs 404 (403 kept); RevenueCat shared header. Copy: consent, win back, leaving, target weight, paywall terms, Terms free tier. Apple and RevenueCat: Retention access, sandbox, Apple sheet, 7c key. Push and HealthKit: categories, switches, purpose strings, device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account. Confirm: scan body limit 20 MB to 24 MB (4a). Dependency: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4 and the high findings. Needs native rebuild and sign-in check. Throttle ruling for 14a Settings ratings.

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json.

## Decisions (never delete)
- Local Postgres and sandbox keys only. Deploys are Isa's.
- English only at launch. es and fr untouched. Locale parity: es and fr must have no keys missing from en.
- Onboarding: target optional; Continue never disabled; calorie floor 1500 (1200 female).
- 402 opens /onboarding/paywall via paywallHref in nav.ts (only builder).
- Deletion: Clerk first, then rows; Clerk 404 counts as deleted.
- AI consent gated on server; Anthropic only when LLM_PROVIDER=claude.
- Only src/lib/billing/purchases.ts imports RevenueCat. Trial only when store says eligible. No price text in Apple messages.
- Retention flag off. No food, body or workout values in analytics. Analytics and notifications off by default.
- Health: null when not granted.
- Snapshots by hand, never -u.
- Rows 16-17: route list from source; rollback is forward fix only.
- Row 18 split 18a-c; BUILT round 493. Secrets scan masks values. No shared guard without approval.
- Redirect finding: tripwire test; flip when guard lands.
- Rate limits only through an existing limiter on AI and feedback routes; none means park, headers only.
- Each test package keeps its own helper copies until Isa approves a shared package.
- Security headers only in existing middleware chain; no HSTS (local HTTP).
- Prompts max 5 numbered steps and one screen or component (loop rejects more). Overrides the 8-step line until the loop changes.
- Scan body limit 24 MB on scan routes, 413 on oversize. Isa may confirm.
- Photo checks: decoded bytes vs maxImageBytes; bounds via pipeline.CheckImageBounds; type via pipeline.SupportedMime plus isHEIC; refused photo writes no scan_sessions row.
- Auth fixed 30 Nov 2026. Stop for auth only on a real auth error from a prompt this session.
- Round 500: 14a follow-up used; flagged again, so 14a set BUILT with leftovers parked (override 6).
- Round 502: row 7 restore step chosen (core launch feature, in progress).

## Gotchas
Jest: full paths, --ci, output redirected, never -u. en.json and detail.tsx fail Prettier at HEAD: never --write. Go TestPG: LUME_TEST_DATABASE_URL on command line only (postgres://localhost:5432/lume_test_local?sslmode=disable). Shell may run Node 24: use Node 22. Every prompt states the loop/phase4 branch rule. govulncheck: run from backend/ only. npm lockfile: back up before update; restore on failure. Local expo-modules-jsi patch in node_modules is lost on npm ci: reapply before any simulator build.

## Round log (condensed)
182-203: Rows 16, 17 BUILT. 204, 209 checkpoints green. 205-208: row 18 steps. 210-479: auth failures and expiry. 480-490: rows 18b and 4a-c. 491-492: govulncheck, Go and x/text. 493: row 18 BUILT. 494: checkpoint green. 495-496: npm audit and safe update. 497-499: 14a Help screen. 500: 14a follow-up, full Jest green. 501: row 7 step round. 502: row 7 restore purchases prompt (5 steps, one component).

## Latest Claude Code report
Round 501 report: 14a leftovers and migration note updated in OWNER_CHECKS; no code changed; full Jest green (351 suites, 2209 tests); tsc 0 errors. Chip wiring open. Loop rejected the round 501 prompt for having 6 steps and more than one component.

## Next
Row 7 finish (restore purchases on paywall, then trial text and StoreKit file, one component per round). Then row 8, row 9, row 19, rows 20 to 30, row 31 last.