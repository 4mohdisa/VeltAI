# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)
NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL. Order: 39 item 2, 41, then soak (10 rounds on changed screens), then stop.
Isa's 8 Dec choices: weigh-ins = Log weight entry on Goals plus Apple Health; loop downloads official brand files itself; Settings cuisines use clay images; Row 42 Continue disabled until measurements are valid.

## Status
Rows 36, 37, 38, 40, 42: BUILT. Row 39: PARTIAL (item 1 done; item 2 steps 1 and 2 done: Log weight and weight trend). Row 41: DIFFERENT. Row 31 soak: rounds 1 to 5 done.

## Current step
Round prompt rejected for multi-component scope. Now: fix 8 eslint import/export errors in src/lib/data/index.ts (one file). Then Row 39 item 2, step 3 of 4 (Apple Health body mass read, same-day rule).

## Next
1. Finish the src/lib/data/index.ts eslint fix.
2. Row 39 item 2 step 3 (Apple Health body mass), step 4, then the owner device check.
3. Row 41: official Strava, WHOOP and Apple Health brand files, downloaded by the loop.
4. Row 31 soak rounds 6 to 10: activity.tsx and training-days.tsx clipping, then the rest of the changed screens.
5. Stop after the soak exit rule.

## Owner checks (OWNER_CHECKS_phase4.md)
- Row 23 device checks: figure looks, Retry touch area, goal scroll, activity, training-days, body type and muscle rows, VoiceOver, grey flame on no-streak state.
- Row 40: snowflake device check. Row 33: seeded recapture, legal review text, support address on 6.7 screen.
- Figure label strings figureLabel and figureLabelBack need es and fr (post launch).
- Gemini gemini-3.5-flash-lite live check; rotate LUME_TEST_GEMINI_API_KEY.
- Install Maestro; set E2E_EMAIL.
- Hosted migrations and web deploy to lume.fit.
- Decide: Meals today date source (nutrition.tsx:73); goals.go:405 floor 1200 when sex unknown vs app 1500; Food tab and Nutrition with no measurements; Custom mode with no measurements; delete cuisines.ts emoji field and legal.privacy and legal.terms strings; both-blank measurements border.
- Apple Health weigh-in device check (after the read is built): enable, grant Body Mass, add weight in Health, see it on Goals.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.

## Parked (polish, post launch)
Food tab pull to refresh blanks rows to skeletons. Duplicated followToday and selectedFoodDate. Per 100 g maths repeated in detailRescale.ts and recipeIngredient.ts. Local SLOTS and round1 in label-scan.tsx. Test warnings non-failing (act()). Prettier is not a gate. Body type cards could use BodyFigure decorative prop. Sex-matched figures. Muscle focus header shows dash while loading. Logging a weight does not change profile weight or targets (by design). Log weight refetch flashes skeleton (could use silent refresh).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Muscle focus heat map uses volume share, decorative for screen readers. Custom with no measurements stores zero targets (logged). Jev advisory only. New strings en only, listed in ENGLISH_ONLY. Weigh-in source: Goals log weight plus Apple Health (Isa, 8 Dec). Same-day: latest entry per day is the chart point. Manual entries win over Health samples on the same day. Health read off by default behind the Settings switch.

## Gotchas
nvm use 22. Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. LUME_TEST_LIVE_AI unset. Component render tests are *.render.test.tsx. react-native-svg host nodes repeat testIDs with numeric colours. Chart line appearance at real card width not yet checked on a device.

## Last gate
tsc 0 errors; Jest 646 suites, 5,501 tests (before row 39 item 1 and soak rounds). Since then: Log weight entry and weight trend (suites green). Known: src/lib/data/index.ts eslint import/export errors (fixing now, one file).