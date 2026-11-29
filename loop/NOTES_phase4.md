# Lume Loop Notes: Phase 4
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge.

## ACTION FOR ISA (read first)
None blocking. Handovers failed on login time limit (rounds 480, 485-487, 490). Run claude auth login or set CLAUDE_CODE_OAUTH_TOKEN if you want handovers. Loop continues without them.

## State (round 494)
BUILT 21 of 39: 1, 2, 2.2, 2b-2d, 3-6, 10-13, 15-18, 14b, 16, 17, 29. Phase 3 rows 6, 13, 14, 15.
PARTIAL: 6b, 7, 8, 9, 14a (in progress), 31. DIFFERENT: 19-28, 30.
Pending checkpoint (round 494): app type check and full Jest after the round 492 Go change.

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
- Backend: 49 id::text queries; schedule sorts before LIMIT 30; swallowed errors; no long text cap; debug screenshots no type check (test build).
- Scan: failed Gemini call writes a scan_sessions row that counts against quota (pinned by TestLabel_CountsQuotaEvenWhenGeminiFails; row 20).
- Type check reads file signatures only; corrupt JPEG-like file reaches Gemini, limited by quota. HEIC and WebP skip bitmap check (15 MB limit).
- Security (row 18 leftovers): injection_pg_test.go baseline photo is still 'hello' (415 on /api/scan). Rate limits untested in report. npm: 22 findings without safe fix; non-breaking npm audit fix (27 of 49, incl. critical shell-quote) not applied; do not take npm's expo or clerk downgrades. High decode-uri-component and query-string need breaking fix.
- Migrations: schema test skips columns; no CONCURRENTLY guard.
- Code: hardcoded strings; 243 console lines; two useApi; reanimated mock; root JS unlinted.
- Tests: 4 refetch and lifecycle gaps.
- Helpers: 6 copies of signedTokens, seedOwner, wantErrorEnvelope.
- Docs: LUME_TEST_DATABASE_URL.
- Rate limits: no shared limiter approved; untested in security report.
- Security headers test covers middleware only, not wiring in main() (inline server).
- Dockerfile golang:1.26-bookworm unpinned: Isa pins to golang:1.26.11-bookworm or later at deploy (OWNER_CHECKS_phase4.md).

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
- Row 18 split 18a-c; set BUILT round 493. Secrets scan masks values. No shared guard without approval.
- Redirect finding: tripwire test; flip when guard lands.
- Rate limits only through an existing limiter on AI and feedback routes; none means park, headers only.
- Each test package keeps its own helper copies until Isa approves a shared package.
- Security headers only in existing middleware chain; no HSTS (local HTTP).
- Prompts max 5 numbered steps (loop enforces 5; brief override of 8 not yet applied by loop). Up to 3 same-kind components.
- Scan body limit 24 MB on /api/scan, /api/scan/label, /api/scan/pipeline, 413 on oversize. Isa may confirm.
- Photo checks: decoded bytes vs maxImageBytes; bounds via pipeline.CheckImageBounds; type via pipeline.SupportedMime plus isHEIC; refused photo writes no scan_sessions row.
- Stops from round 442 onward were due to external auth failure only. Auth fixed 30 Nov 2026.
- Round 491: govulncheck closed with result recorded.
- Round 492: Go 1.26.11 and x/text v0.41.0 done. App type check and Jest not run; leftover now covered by round 494 checkpoint.
- Round 493: chose 14a over row 7 and row 19 (smaller task; Jev confidence 0.11, clean-finish 7%).
- Round 494: checkpoint chosen over 14a (Jev 82% on 14a). Reason: loop requires checkpoint; round 492 never ran app type check or Jest after Go change; a green baseline first isolates 14a failures.

## Gotchas
Jest: full paths, --ci, output redirected, never -u. en.json and detail.tsx fail Prettier at HEAD: never --write. Go TestPG: LUME_TEST_DATABASE_URL on command line only (postgres://localhost:5432/lume_test_local?sslmode=disable). Shell may run Node 24: use Node 22. Every prompt states the loop/phase4 branch rule. govulncheck: run from backend/ only (root uses Go 1.26.5).

## Round log (condensed)
182-203: Rows 16, 17 BUILT. 204, 209 checkpoints green. 205-207: row 18 steps. 208: redirect tripwire. 210-441: auth failures. 442-479: auth expired, stopped. 480-490: rows 18b and 4a-c. 491: govulncheck recorded. 492: Go and x/text fix; flagged. 493: row 18 BUILT; 14a wiring started. 494: checkpoint (type check and Jest).

## Latest Claude Code report
Round 492: backend go.mod to 1.26.11, x/text v0.41.0 (x/sync v0.22.0). Go build, vet and race tests pass on Postgres (45 packages). govulncheck from backend/: 18 reachable and 6 unreachable findings now 0. App type check and Jest not run (flagged). Loop rejected round 493 prompt for 8 steps (max 5).