# Lume Loop Notes: Phase 4
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge.

## ACTION FOR ISA (read first)
None blocking. Handovers fail: Claude login expired. Run claude auth login or claude setup-token and set CLAUDE_CODE_OAUTH_TOKEN if you want handovers. The loop continues without them.
OWNER: apply supabase/migrations/20261130000001_feedback_feature_rating.sql to hosted Supabase before deploying the backend (feedback save and read fail without it).

## State (round 500)
BUILT 21 of 39: 1, 2, 2.2, 2b-2d, 3-6, 10-13, 15-18, 14b, 16, 17, 29. Phase 3 rows 6, 13, 14, 15.
PARTIAL: 6b, 7, 8, 9, 14a (Help screen built; feature_rated, Ask me switch, don't ask again, npm run feedback open), 31. DIFFERENT: 19-28, 30.
Last checkpoint green: round 494 (tsc 0 errors, Jest 350 suites and 2190 tests).
Round 499 report: Help screen built, backend feature_rating added, 128 tests in changed files pass. Full Jest not run (flagged). Round 500 is the one follow-up.
npm: safe lockfile update done in round 496 (39 findings left, 6 high, all need breaking or major moves).

## Parked (fix only in its row)
- Debug: null context; retry drops fields.
- Food: scan log delete FK; portion pref wipes meal type; saved food skips nutrition checks.
- Gym: exercise POST 200 not 201; session PATCH accepts future date and negative duration.
- Goals: weight_goal, activity_level, source unchecked; onboarding skips sex, units.
- Recipes: random UUID order; PATCH, meal_type unchecked.
- Integrations: sync caps 50/25; expired token 502; unknown provider 503.
- Feedback 14a: feature_rated event, Ask me switch, don't ask again, npm run feedback; leaving_reason rows show in export.
- Legal: web legal lacks push, Sentry, PostHog.
- Push: DELETE after 401; stale tokens.
- Schedules: meal median across midnight; quiet hours.
- RevenueCat ignores PAUSED, EXTENDED, NON_RENEWING, TEMPORARY.
- Backend: 49 id::text queries; schedule sorts before LIMIT 30; swallowed errors; no long text cap; debug screenshots no type check.
- Scan: failed Gemini call writes scan_sessions row that counts against quota (row 20).
- Scan: type check reads file signatures only; HEIC and WebP skip bitmap check.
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
Migration approvals (food delete, recipe order); integration paging; null context fix; null byte 400 guard; shared test helper; shared rate limiter or redirect guard; coverage scope; 403 vs 404 (403 kept); RevenueCat shared header. Copy: consent, win back, leaving, target weight, paywall terms, Terms free tier. Apple and RevenueCat: Retention access, sandbox, Apple sheet, 7c key. Push and HealthKit: categories, switches, purpose strings, device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account. Confirm: scan body limit 20 MB to 24 MB (4a). Dependency: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4 and the high findings. Needs native rebuild and sign-in check (Isa decision). Throttle ruling for 14a Settings ratings (one per feature per day applies; Isa may make it unlimited).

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
- Prompts max 5 numbered steps (loop limit), one screen or component per prompt.
- Scan body limit 24 MB on scan routes, 413 on oversize. Isa may confirm.
- Photo checks: decoded bytes vs maxImageBytes; bounds via pipeline.CheckImageBounds; type via pipeline.SupportedMime plus isHEIC; refused photo writes no scan_sessions row.
- Stops from round 442 onward were due to external auth failure only. Auth fixed 30 Nov 2026.
- Round 491: govulncheck closed. Round 492: Go 1.26.11 and x/text v0.41.0 done.
- Round 493: chose 14a over row 7 and row 19. Round 494: checkpoint green.
- Round 495-496: npm audit; safe lockfile update applied; fix to majors not applied.
- Round 497-499: 14a chosen over rows 7, 18, 19.
- Round 500: 14a follow-up (one allowed, flagged report) before row 7.

## Gotchas
Jest: full paths, --ci, output redirected, never -u. en.json and detail.tsx fail Prettier at HEAD: never --write. Go TestPG: LUME_TEST_DATABASE_URL on command line only (postgres://localhost:5432/lume_test_local?sslmode=disable). Shell may run Node 24: use Node 22. Every prompt states the loop/phase4 branch rule. govulncheck: run from backend/ only. npm lockfile: back up before update; restore on failure. Local expo-modules-jsi patch in node_modules is lost on npm ci: reapply before any simulator build.

## Round log (condensed)
182-203: Rows 16, 17 BUILT. 204, 209 checkpoints green. 205-208: row 18 steps, redirect tripwire. 210-479: auth failures and expiry. 480-490: rows 18b and 4a-c. 491-492: govulncheck, Go and x/text. 493: row 18 BUILT; 14a wiring started. 494: checkpoint green. 495-496: npm audit and safe update. 497-499: 14a Help screen. 500: 14a follow-up (full Jest, tsc, lint, row line).

## Latest Claude Code report
Round 499: Help and feedback screen built with feature picker, rating, note and My feedback; backend feature_rating kind and GET /api/feedback added; migration applied to lume_test_local only. Go suite passes in 45 packages; tsc 0 errors; 6 changed suites 128 tests pass. Full Jest not run. Simulator not run. Open: leaving_reason rows appear in export.