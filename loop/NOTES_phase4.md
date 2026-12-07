# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)
ISA 8 Dec (later): rows 37 and 38 MOVED OUT of the loop to a separate 3D body project (BODY3D_PLAN.md, branch body3d). Never touch src/components/body or body figure drawing code. Row 39 is DATA ONLY now: Log weight, Apple Health weight and bodyProgressInputs in src/lib/body/progress.ts, no drawing. Rows 42 and 36 are still DIFFERENT in PHASE4_ROWS.md: finish them too.
NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL. Order: 39 item 2 (step 4), 41, then soak (10 rounds on changed screens), then stop.
Isa's 8 Dec choices: weigh-ins = Log weight entry on Goals plus Apple Health; loop downloads official brand files itself; Settings cuisines use clay images; Row 42 Continue disabled until measurements are valid.

## Status
Rows 36, 37, 38, 40, 42: BUILT. Row 39: PARTIAL (item 1 done; item 2 steps 1 to 3 done: Log weight, weight trend, Health read gated by flag). Row 41: DIFFERENT. Row 31 soak: rounds 1 to 5 done.

## Current step
Row 39 item 2, step 4 of 4 (Your progress figure from the weight trend). Step 3 leftovers (real Health provider, Settings switch) are row 11 owner device steps.

## Next
1. Row 39 item 2 step 4, then mark row 39 BUILT.
2. Row 41: official Strava, WHOOP and Apple Health brand files, downloaded by the loop.
3. Row 31 soak rounds 6 to 10: activity.tsx and training-days.tsx clipping, then the rest of the changed screens.
4. Stop after the soak exit rule.

## Owner checks (OWNER_CHECKS_phase4.md)
- Row 23 device checks: figure looks, Retry touch area, goal scroll, activity, training-days, body type and muscle rows, VoiceOver, grey flame on no-streak state.
- Row 40: snowflake device check. Row 33: seeded recapture, legal review text, support address on 6.7 screen.
- Figure label strings figureLabel and figureLabelBack need es and fr (post launch).
- Gemini gemini-3.5-flash-lite live check; rotate LUME_TEST_GEMINI_API_KEY.
- Install Maestro; set E2E_EMAIL.
- Hosted migrations and web deploy to lume.fit.
- Decide: Meals today date source (nutrition.tsx:73); goals.go:405 floor 1200 when sex unknown vs app 1500; Food tab and Nutrition with no measurements; Custom mode with no measurements; delete cuisines.ts emoji field and legal.privacy and legal.terms strings; both-blank measurements border.
- Row 11 Apple Health: real HealthKit provider, Settings switch (sets appleHealthEnabled and calls requestRead), purpose strings. Device steps: enable, grant Body Mass, add weight in Health, see it on Goals.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.

## Parked (polish, post launch)
Food tab pull to refresh blanks rows to skeletons. Duplicated followToday and selectedFoodDate. Per 100 g maths repeated in detailRescale.ts and recipeIngredient.ts. Local SLOTS and round1 in label-scan.tsx. Test warnings non-failing (act()). Prettier is not a gate. Body type cards could use BodyFigure decorative prop. Sex-matched figures. Muscle focus header shows dash while loading. Logging a weight does not change profile weight or targets (by design). Log weight refetch flashes skeleton (could use silent refresh). The no-streak state on streak.tsx still uses the SF Symbol flame.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Muscle focus heat map uses volume share, decorative for screen readers. Custom with no measurements stores zero targets (logged). Jev advisory only. New strings en only, listed in ENGLISH_ONLY. Weigh-in source: Goals log weight plus Apple Health (Isa, 8 Dec). Same-day: latest entry per day is the chart point. Manual entries win over Health samples on the same day. Health read off by default behind the Settings switch. Prompts carry at most 5 numbered steps (validator limit). Row 39 step 4 chosen over row 11 (native and device work, owner steps).

## Gotchas
nvm use 22. Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. LUME_TEST_LIVE_AI unset. Component render tests are *.render.test.tsx. react-native-svg host nodes repeat testIDs with numeric colours. Chart line appearance at real card width not yet checked on a device.

## Last gate
tsc 0 errors; Jest 646 suites, 5,501 tests (before row 39 item 1 and soak rounds). Since then: Log weight entry, weight trend, Health read gate (suites green). Row 39 step 4 in progress.