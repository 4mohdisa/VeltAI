# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)

NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL.
Rule: a row is BUILT only when every numbered item is done and tested.
Branch: loop/phase4 only. Never switch, push, merge or commit. Never edit this file.

## Decisions from Isa (8 Dec)
- Rows 37 and 38 moved to 3D project (BODY3D_PLAN.md, branch body3d). Never touch src/components/body or body figure drawing code.
- Row 39 is DATA ONLY (Log weight, Apple Health weight, bodyProgressInputs). No drawing. Do not ask again.
- Weigh-ins = Log weight entry on Goals plus Apple Health.
- Loop downloads official brand files itself (row 41).
- Settings cuisines use clay images.
- Row 42 Continue disabled until measurements are valid.

## Status
BUILT: 36, 37, 38, 39, 40, 42. DIFFERENT: 41. Row 31 soak: rounds 1 to 5 done.
Row 39 item 2 (Goals progress figure) removed by Isa's 8 Dec decision (no drawing).

## Current step
Checkpoint round (prompt rewritten after rejection for missing loop/phase4 rule): full tsc and full app Jest. Fix only one red file if a gate is red.

## Next
1. Checkpoint result. If red, fix the named file first.
2. Row 41 BUILT (official Strava, WHOOP, Apple Health files, BrandIcon, tests).
3. Row 31 soak rounds 6 to 10: activity.tsx and training-days.tsx clipping, then the rest of the changed screens.
4. Stop after the soak exit rule.

## Owner checks (OWNER_CHECKS_phase4.md)
- Row 23 device checks: figure looks, Retry touch area, goal scroll, activity, training-days, body type and muscle rows, VoiceOver, grey flame on no-streak state.
- Row 40: snowflake device check. Row 33: seeded recapture, legal review text, support address on 6.7 screen.
- figureLabel and figureLabelBack need es and fr (post launch).
- Gemini gemini-3.5-flash-lite live check; rotate LUME_TEST_GEMINI_API_KEY.
- Install Maestro; set E2E_EMAIL.
- Hosted migrations and web deploy to lume.fit.
- Decide: Meals today date source (nutrition.tsx:73); goals.go:405 floor 1200 when sex unknown vs app 1500; Food tab and Nutrition with no measurements; Custom mode with no measurements; delete cuisines.ts emoji field and legal.privacy and legal.terms strings; both-blank measurements border.
- Row 11 Apple Health: real HealthKit provider, Settings switch (sets appleHealthEnabled, calls requestRead), purpose strings. Device steps: enable, grant Body Mass, add weight in Health, see it on Goals.
- Confirm bodyProgressInputs mapping (body fat Deurenberg, body type offsets, training share 0 to 1) in src/lib/body/progress.ts.
- Apple Health mark: check Apple's terms; park if not allowed.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.

## Parked (polish, post launch)
Food tab pull to refresh blanks rows to skeletons. Duplicated followToday and selectedFoodDate. Per 100 g maths repeated in detailRescale.ts and recipeIngredient.ts. Local SLOTS and round1 in label-scan.tsx. Test warnings non-failing (act()). Prettier is not a gate. Sex-matched figures. Muscle focus header shows dash while loading. Logging a weight does not change profile weight or targets (by design). Log weight refetch flashes skeleton. No-streak state on streak.tsx still uses the SF Symbol flame. Blank ft/in state has no black border. Body type cards could use BodyFigure decorative prop. Nothing in the app calls bodyProgressInputs yet. Health body mass read only tested against mock provider.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Muscle focus heat map uses volume share, decorative for screen readers. Custom with no measurements stores zero targets (logged). Jev advisory only. New strings en only, listed in ENGLISH_ONLY. Same-day: latest entry per day is the chart point. Manual entries win over Health samples on the same day. Health read off by default behind the Settings switch. Prompts carry at most 8 numbered steps. Row 39 BUILT: weightEnds and bodyProgressInputs in src/lib/body/progress.ts, mapping chosen by the loop, to be confirmed by Isa.

## Gotchas
nvm use 22. Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. LUME_TEST_LIVE_AI unset. Component render tests are *.render.test.tsx. react-native-svg host nodes repeat testIDs with numeric colours. BODY3D_PLAN.md and assets/body3d are untracked; do not touch.

## Last gate
tsc 0 errors; Jest 646 suites, 5,501 tests (before row 39 item 1 and soak). Since then: Log weight, weight trend, Health read gate, Goals change figure, bodyProgressInputs and weightEnds (suites green). Checkpoint round re-runs both.