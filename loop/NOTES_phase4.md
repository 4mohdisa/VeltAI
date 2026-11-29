# Lume Loop Notes: Phase 4
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge.

## ACTION FOR ISA (read first)
None blocking. Handovers fail: Claude login expired (rounds 480, 485-487, 490, 495 handover). Run claude auth login or claude setup-token and set CLAUDE_CODE_OAUTH_TOKEN if you want handovers. The loop continues without them.

## State (round 496)
BUILT 21 of 39: 1, 2, 2.2, 2b-2d, 3-6, 10-13, 15-18, 14b, 16, 17, 29. Phase 3 rows 6, 13, 14, 15.
PARTIAL: 6b, 7, 8, 9, 14a (in progress), 31. DIFFERENT: 19-28, 30.
Round 494 checkpoint green: tsc 0 errors, Jest 350 suites and 2190 tests pass.
Round 495 npm: fix not applied (protected and major moves). Round 496: safe lockfile update, one follow-up round.

## Parked (fix only in its row)
- Debug: null context; retry drops fields.
- Food: scan log delete FK; portion pref wipes meal type; saved food skips nutrition checks.
- Gym: exercise POST 200 not 201; session PATCH accepts future date and negative duration.
- Goals: weight_goal, activity_level, source unchecked; onboarding skips sex, units.
- Recipes: random UUID order; PATCH, meal_type unchecked.
- Integrations: sync caps 50/25; expired token 502; unknown provider 503.
- Feedback 14a: in progress. Delete leftover chip code if not wired.
- Legal: web legal lacks push, Sentry, PostHog.
- Push: DELETE after 401; stale tokens.
- Schedules: meal median across midnight; quiet hours.
- RevenueCat ignores PAUSED, EXTENDED, NON_RENEWING, TEMPORARY.
- Backend: 49 id::text queries; schedule sorts before LIMIT 30; swallowed errors; no long text cap; debug screenshots no type check.
- Scan: failed Gemini call writes scan_sessions row that counts against quota (row 20).
- Scan: type check reads file signatures only; HEIC and WebP skip bitmap check.
- Security: injection_pg_test.go baseline photo is 'hello' (415 on /api/scan). Rate limits untested in report. npm: 22 findings without safe fix; no expo or clerk downgrades; high decode-uri-component and query-string need breaking fix.
- Migrations: schema test skips columns; no CONCURRENTLY guard.
- Code: hardcoded strings; 243 console lines; two useApi; reanimated mock; root JS unlinted.
- Tests: 4 refetch and lifecycle gaps.
- Helpers: 6 copies of signedTokens, seedOwner, wantErrorEnvelope.
- Docs: LUME_TEST_DATABASE_URL.
- Security headers test covers middleware only, not wiring in main().
- Dockerfile golang:1.26-bookworm unpinned: Isa pins to golang:1.26.11-bookworm or later at deploy (OWNER_CHECKS_phase4.md).

## Blocked on Isa (do not retry)
Migration approvals (food delete, recipe order); integration paging; null context fix; null byte 400 guard; shared test helper; shared rate limiter or redirect guard; coverage scope; 403 vs 404 (403 kept); RevenueCat shared header. Copy: consent, win back, leaving, target weight, paywall terms, Terms free tier. Apple and RevenueCat: Retention access, sandbox, Apple sheet, 7c key. Push and HealthKit: categories, switches, purpose strings, device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account. Confirm: scan body limit 20 MB to 24 MB (4a). Dependency: expo, expo-router, @clerk/* major or minor upgrades as a separate task with native rebuild and sign-in check (Isa decision).

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json.

## Decisions (never delete)
- Local Postgres and sandbox keys only. Deploys are Isa's.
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
- Prompts max 5 numbered steps. Up to 3 same-kind components.
- Scan body limit 24 MB on scan routes, 413 on oversize. Isa may confirm.
- Photo checks: decoded bytes vs maxImageBytes; bounds via pipeline.CheckImageBounds; type via pipeline.SupportedMime plus isHEIC; refused photo writes no scan_sessions row.
- Stops from round 442 onward were due to external auth failure only. Auth fixed 30 Nov 2026.
- Round 491: govulncheck closed. Round 492: Go 1.26.11 and x/text v0.41.0 done.
- Round 493: chose 14a over row 7 and row 19 (smaller task).
- Round 494: checkpoint green.
- Round 495: npm non-breaking fix chosen over 14a.
- Round 496: one follow-up on npm task (partly done flag); Jev ask ranked first but ask is not allowed, so run.

## Gotchas
Jest: full paths, --ci, output redirected, never -u. en.json and detail.tsx fail Prettier at HEAD: never --write. Go TestPG: LUME_TEST_DATABASE_URL on command line only (postgres://localhost:5432/lume_test_local?sslmode=disable). Shell may run Node 24: use Node 22. Every prompt states the loop/phase4 branch rule. govulncheck: run from backend/ only. npm lockfile: back up before update; restore on failure.

## Round log (condensed)
182-203: Rows 16, 17 BUILT. 204, 209 checkpoints green. 205-207: row 18 steps. 208: redirect tripwire. 210-479: auth failures and expiry. 480-490: rows 18b and 4a-c. 491: govulncheck. 492: Go and x/text fix. 493: row 18 BUILT; 14a wiring started. 494: checkpoint green. 495: npm audit report, fix not applied. 496: npm safe lockfile update (follow-up).

## Latest Claude Code report
Round 495: npm audit fix not applied (moves expo, expo-router, @clerk/*). Recommended safe update of 9 packages plus transitive deps (22 lockfile entries, 39 findings left in trial, untested). Open: rate limits untested in SECURITY_TEST_REPORT.md; injection_pg_test baseline photo 'hello'.