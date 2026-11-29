HANDOVER, loop/phase4, 30 Nov 2026 (after round 532)

ROWS (PHASE4_ROWS.md, as last seen)
BUILT: 1-5, 2.2, 2b-2d, 6, 7, 8, 10-12b, 13, 14, 14a, 14b, 15-19, 21, 22, 29.
PARTIAL: 6b, 9, 20, 31. DIFFERENT: 23-28, 30.
Row 22 was set BUILT on instruction, but its defined scope (coverage report, state matrix, parity, accessibility) was not done. 14a, 16 and 18 notes list open work; 14a's note is stale on chip wiring.

THIS SESSION
7: StoreKit file. 8: manage, banner, expired to paywall. 9: webhook 700 ms test, fixture. 19: load tool, index, pool settings. 20: AI contract tests. 21: food API tests, missing field. 22: dash for unknown per100. 14a: chip wired (not HealthKit).
Verify green round 512. Last full Jest: 352 suites, 2242 tests, before row 22 and 14a. tsc 0 errors.

IN PROGRESS
Nothing half done. Next: full Jest, then chip look in simulator (row 23).

FILES
src/lib/feedback/featureUse.ts; src/components/feedback; src/lib/food/detailSubject.ts; src/lib/data/mappers.ts; src/app/food/detail.tsx; backend/cmd/loadtest; backend/tests/ai_live; backend/internal/food/search.go; backend/internal/db/db.go; OWNER_CHECKS_phase4.md.

DECISIONS
Chip prompt recorded when shown, so ignored chips obey the daily limit; this also blocks Settings ratings.
per100 sits beside the old number fields; unknown still logs 0.
Pool default 10 matches DEPLOY.md, about 10% slower locally.
leaving_reason rows kept in export.
New strings en only, listed in localeParity.test.ts.

GOTCHAS
nvm use 22. No git unless allowed. Never jest -u. Re-seed before loadtest (tools/seed load), then plain seed.
Live AI needs LUME_TEST_LIVE_AI=1; one call used. No typecheck script; use npx tsc.
npm ci removes the local expo-modules-jsi patch.

BLOCKED ON ISA
Live Gemini photo scan 404 for gemini-2.5-flash, hardcoded in both scan clients; replacement model needs approval (launch risk). Cause unproven.
Anthropic test key; win back and leaving copy; Apple retention access; product IDs; apply migrations 20261130000001 and 20261201000001; row 22 scope; Settings rating throttle.

NOT FIXED
Food tab "+" logs unknown calories as 0; search row and recipes show 0. AFCD macros become 0. Both search sources down looks like no results. Scan accepts null or {}. Apple webhook checks no signature. CONFIG.md prices.