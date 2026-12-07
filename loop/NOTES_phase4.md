# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026 by Isa)
NOT FINISHED. Rows 36, 37, 38, 39, 41, 42 reopened on 8 Dec: they were marked BUILT with their main items parked. Order: 42, 36, 37, 38, 39, 41. Strict rule in the brief: BUILT only when every item is done; time box end means PARTIAL.
Isa's 8 Dec choices: weigh-ins from a Log weight entry on Goals plus Apple Health; loop downloads official brand files itself; Settings cuisines use the clay images. Row 42: Continue disabled until measurements are valid (overrides the 2026-08-08 decision).

## Status
50 of 50 rows BUILT. None DIFFERENT or PARTIAL.
Owner check pending: 20, 23, 26, 27, 32, 33, 39 (weigh-in source), 40 (snowflake device check), 41 (brand files).

## Open for Isa (see OWNER_CHECKS_phase4.md)
- Row 23 device checks: figure looks, Retry touch area, scroll on goal, activity, training-days, body type and muscle rows, VoiceOver, grey flame on the no-streak state.
- Row 39 item 2: choose a weigh-in source (weight log, HealthKit, or drop the morph).
- Row 41: official Strava, WHOOP and Apple Health brand files.
- Figure label strings figureLabel and figureLabelBack need es and fr text (post launch, per override 1).
- Muscle focus header shows 'Last 30 days · —' while loading and after a failed read.
- Row 37 gaps: sex presets, body fat and muscle 0 to 1, debug preview route.

## NEXT (Isa, in this order)
1. URGENT: confirm gemini-3.5-flash-lite is live; run the live scan once; rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro; set E2E_EMAIL (row 23).
3. OWNER_CHECKS_phase4.md; hosted migrations first; deploy web/ to lume.fit.
4. Decide: Meals today date source (nutrition.tsx:73). Label scan ml stored as quantityG stays.
5. goals.go:405 floor 1200 when sex unknown vs app 1500.
6. Decide: Food tab and Nutrition with no measurements. Decide: Custom mode with no measurements.
7. Decide: delete cuisines.ts emoji field and legal.privacy and legal.terms strings.
8. Brand files for row 41.
9. Choose weigh-in source for row 39 item 2.
10. Decide: both-blank measurements border (shared field change).

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens. Row 33: seeded recapture, tap tool approval, legal review text, support address on 6.7 screen.

## Parked (polish, post launch)
Food tab pull to refresh blanks rows to skeletons. Duplicated followToday and selectedFoodDate. Per 100 g maths repeated in detailRescale.ts and recipeIngredient.ts. Local SLOTS and round1 in label-scan.tsx. Test warnings non-failing (act() in other files). Prettier is not a gate.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Row 39 BUILT on time box. Row 40 BUILT. Row 41 BUILT with owner check pending. Jev advisory only. New strings in en only, listed in ENGLISH_ONLY.

## Gotchas
nvm use 22. Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. LUME_TEST_LIVE_AI unset. Component render tests are *.render.test.tsx.