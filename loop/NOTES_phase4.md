# Lume Loop Notes: Phase 4
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge.

## ACTION FOR ISA (read first)
None. Handovers failed at rounds 480, 485-487 and 490 (login time limit). Run claude auth login or set CLAUDE_CODE_OAUTH_TOKEN if you want handovers to work. Loop continues without them.

## State (round 491)
BUILT 20 of 39: 1, 2, 2.2, 2b-2d, 3-6, 10-17, 14b, 29. Phase 3 rows 6, 13, 14, 15.
PARTIAL: 6b, 7, 8, 9, 14a, 18b, 18c, 31. DIFFERENT: 19-28, 30. 18a done. 18b done (steps 1-5).
18c: step 1 report and npm audit done (49 findings listed). govulncheck still open (round 491 follow-up).

## Parked (fix only in its row)
- Debug: null context; retry drops fields.
- Food: scan log delete FK; portion pref wipes meal type; saved food skips nutrition checks.
- Gym: exercise POST 200 not 201; session PATCH accepts future date and negative duration.
- Goals: weight_goal, activity_level, source unchecked; onboarding skips sex, units.
- Recipes: random UUID order; PATCH, meal_type unchecked.
- Integrations: sync caps 50/25; expired token 502; unknown provider 503.
- Feedback 14a: wire or delete chip before 31.
- Legal: web legal lacks push, Sentry, PostHog.
- Push: DELETE after 401; stale tokens.
- Schedules: meal median across midnight; quiet hours.
- RevenueCat ignores PAUSED, EXTENDED, NON_RENEWING, TEMPORARY.
- Backend: 49 id::text queries; schedule sorts before LIMIT 30; swallowed errors; no long text cap; debug screenshots no type check (test build).
- Scan: failed Gemini call writes a scan_sessions row that counts against the free quota (pinned by TestLabel_CountsQuotaEvenWhenGeminiFails; row 20).
- Type check reads file signatures only; a corrupt JPEG-like file reaches Gemini, limited by quota. HEIC and WebP skip bitmap check (15 MB limit).
- Security: injection_pg_test.go baseline photo is still hello (415 on /api/scan); fix in 18c.
- Security: npm critical shell-quote via react-devtools-core; high decode-uri-component and query-string via expo-router (breaking fix only). Do not take npm's expo or clerk downgrades.
- Migrations: schema test skips columns; no CONCURRENTLY guard.
- Code: hardcoded strings; 243 console lines; two useApi; reanimated mock; root JS unlinted.
- Tests: 4 refetch and lifecycle gaps.
- Helpers: 6 copies of signedTokens, seedOwner, wantErrorEnvelope.
- Docs: LUME_TEST_DATABASE_URL.
- Rate limits: no shared limiter approved; untested in security report.
- Security headers test covers middleware only, not its wiring in main() (inline server).

## Blocked on Isa (do not retry)
Migration approvals (food delete, recipe order); integration paging; null context fix; null byte 400 guard; shared test helper; shared rate limiter or redirect guard; coverage scope; 403 vs 404 (403 kept); RevenueCat shared header. Copy: consent, win back, leaving, target weight, paywall terms, Terms free tier. Apple and RevenueCat: Retention access, sandbox, Apple sheet, 7c key. Push and HealthKit: categories, switches, purpose strings, device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account, npm audit. Confirm: scan body limit 20 MB to 24 MB (4a).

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
- Rows 16-17: route list from source; migration tests drive deploy/migrate.sh; rollback is forward fix only.
- Row 18 split 18a-c. Secrets scan masks values. No shared guard without approval.
- Redirect finding: tripwire test; flip when guard lands.
- Rate limits only through an existing limiter on AI and feedback routes; none means park, headers only.
- Each test package keeps its own helper copies until Isa approves a shared package.
- Security headers only in existing middleware chain; no HSTS (local HTTP).
- Prompts max 5 numbered steps, up to 3 same-kind components.
- Stops from round 442 onward were due to external auth failure only. Auth fixed 30 Nov 2026.
- Scan body limit 24 MB on /api/scan, /api/scan/label and /api/scan/pipeline (shared checkPhoto), 413 on oversize. Isa may confirm.
- Photo checks: decoded bytes vs maxImageBytes; bounds via pipeline.CheckImageBounds; type via pipeline.SupportedMime plus isHEIC; refused photo writes no scan_sessions row.
- Round 489: chose step 5 over 18c (Jev 45% clean, risk 1.1). Smaller tasks preferred.
- Round 490: chose 18c step 1 over injection baseline fix. Npm audit fix --force forbidden; Jest stays pinned.
- Round 491: flagged partly done; one follow-up allowed. Chose govulncheck (smallest; Jev clean 13%, risk 1.1). npm fixes and injection baseline wait.

## Gotchas
Jest: full paths, --ci, output redirected, never -u. en.json and detail.tsx fail Prettier at HEAD: never --write. Go TestPG: LUME_TEST_DATABASE_URL on command line only (postgres://localhost:5432/lume_test_local?sslmode=disable). Shell may run Node 24: use Node 22. Every prompt states the loop/phase4 branch rule.

## Round log (condensed)
182-203: Rows 16, 17 BUILT. 204, 209 checkpoints green. 205: 18a done. 206-207: 18b steps 1-2. 208: redirect tripwire. 210-441: auth failures. 442-479: auth expired, stopped. 480: step 3. 481: checkpoint green. 482, 485, 488: rejected (too many steps or components). 483-484: 4a done and verified on Postgres. 486: 4b photo guards on /api/scan. 487: 4c label route. 489: pipeline route uses checkPhoto. 490: 18c step 1 report and npm audit; govulncheck missing (flagged partly done).

## Latest Claude Code report
Round 490: SECURITY_TEST_REPORT.md scan limits corrected (24 MB, 413, 415, 400), photo guards section added, npm audit recorded (1 critical, 14 high, 34 moderate; 27 of 49 have a non-breaking fix per npm). Tests pass for security, scan_pipeline and scan on Postgres. govulncheck not installed. Ran on Node 24.

## Latest handover summary
Round 487 and 490 handovers failed (login time limit). Plugin expo not installed (project settings). Jev round 490: run 79 percent, last task clean 13 percent, risk 1.1 of 2. Smaller tasks preferred.