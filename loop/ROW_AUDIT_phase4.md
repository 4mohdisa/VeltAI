# Row audits, Phase 4

## Row 42 audit round 567

Re-verified 11 Dec 2026 after Isa reopened Rows 42, 36, 39 and 41 on 8 Dec. Each test below passes, and each was mutation checked: the guarding code was broken by hand, the test failed, and the file was restored byte for byte.

1. Onboarding measurements screen: Continue stays disabled until age, height and current weight are valid; inline hint says what is missing.
   DONE. src/app/onboarding/measurements.tsx (Button disabled={waiting}, continueNeeds hint from stillBlank). Test: src/__tests__/render/onboardingMeasurementsContinueGate.render.test.tsx, 9 pass; with disabled={false}, 8 fail.
2. Targets are never derived from blanks: deriveTargets.ts and backend/internal/goals/derive.go both return a clear missing measurements result instead of 0 g protein, changed together with matching tests.
   DONE. src/lib/onboarding/deriveTargets.ts returns null on a blank age, height or weight; backend/internal/goals/derive.go returns ErrMissingMeasurements. Tests: src/__tests__/deriveGoals.test.ts (blank case fails with the null guard removed) and backend/internal/goals/derive_app_parity_test.go TestDeriveGoalsMissingMeasurements (FAIL with the Go guard removed); src/lib/onboarding/deriveTargetsParity.test.ts and TestDeriveGoalsMatchesApp keep app and Go in step.
3. Goals screen for a user with no measurements shows Add your measurements with a link to edit them, instead of the calorie floor and 0 g protein.
   DONE. src/app/profile/goals.tsx (needsMeasurements branch, goals.needsMeasurements.* keys). Test: src/__tests__/render/goalsNeedsMeasurements.render.test.tsx, 7 pass; with needsMeasurements forced false, 3 fail.
4. Existing seeded users with measurements are unchanged.
   DONE. Value tests with measurements: src/__tests__/deriveGoals.test.ts (for example 2760 kcal, 144 g protein), src/__tests__/render/goalsPlan.render.test.tsx, the "with measurements" case in goalsNeedsMeasurements, and TestDeriveGoalsMatchesAppTable; with deriveTargets forced to null, 7 of 11 deriveGoals tests fail.

Result: 4 of 4 DONE. Status BUILT. Owner device check still pending in OWNER_CHECKS_phase4.md (Row 42).

## Row 36 audit round 568

Re-verified 11 Dec 2026. Each test passes and was mutation checked: the guarding code or asset was broken by hand, the test failed, and the file was restored byte for byte.

1. Download every file listed in assets/onboarding/MANIFEST.json into assets/onboarding/.
   DONE. All 20 manifest names ship at @2x and @3x in assets/onboarding/. Test: src/__tests__/onboardingAssets.test.ts ("ships @2x and @3x"); with goal_lose_weight@2x.png moved out, 2 fail.
2. Trim transparent edges and export @2x and @3x PNG at the display size (about 56 pt), small file size.
   DONE. Trimmed by scripts/trimOnboardingPng.js; @3x is 1.5 times @2x (approved rule); longer side of every @2x is 112 px; shipped total 1.1 MB, under 1.5 MB. Tests: onboardingAssets.test.ts "trimmed" (an untrimmed _raw copy fails), "1.5 times" (@2x copied over @3x fails), "under 1.5 MB", and the new "sized for a 56 pt display" (@3x copied over @2x fails), added this round.
3. Show them with expo-image in the existing option cards, layout and copy unchanged, no emoji left (remove the flag).
   DONE. src/components/onboarding/OptionCard.tsx (expo-image) for src/app/onboarding/goal.tsx, activity.tsx, training-days.tsx; src/app/onboarding/cuisine.tsx with src/components/onboarding/cuisines.ts. Tests: the "clay image" test in onboardingGoal, onboardingActivity and onboardingTrainingDays render tests (image dropped from OptionCard, 1 fails in each); onboardingCuisine "no emoji" (a flag in the en label fails); new src/__tests__/render/onboardingClayGraphics.render.test.tsx checks no emoji on Goal, Activity and Training days (an emoji before the label fails all 3).
4. Add an accessibility label per option; images are decorative.
   DONE. accessibilityLabel={label} on OptionCard and the cuisine tile; images have accessible={false}. Tests: label lookups in onboardingGoal (label removed, 6 of 7 fail) and onboardingCuisine (6 of 8 fail); decorative: onboardingCuisine "stay decorative" (accessible true fails) and the new onboardingClayGraphics test for OptionCard (accessible true fails all 3). Before this round no test guarded the OptionCard images being decorative.
5. If a download fails, park that one and keep the old icon.
   DONE (not triggered). No download failed: every manifest file is present, proven by item 1's test; OptionCard still falls back to its icon when no image is given.

Result: 5 of 5 DONE. Status BUILT. Device check stays in OWNER_CHECKS_phase4.md (Row 36).

## Row 39 audit round 571

Audit only, 11 Dec 2026: no code changed and no mutation checks run this round (read and run only). Row 39 is data only: weigh-ins and bodyProgressInputs, nothing drawn.

1. A small Log weight entry on the Goals screen that saves through the existing api.bodyWeight endpoint (backend route and Go test only if missing).
   DONE and tested. src/app/profile/goals.tsx:113 calls saveWeighIn (src/lib/data/weighIns.ts:21), which posts through api.bodyWeight.create (src/lib/api.ts:1282). The route already exists: POST /api/body-weight at backend/internal/goals/goals.go:141. Tests: src/__tests__/weighIns.test.ts, src/__tests__/bodyWeightEntry.test.ts, src/__tests__/render/goalsLogWeight.render.test.tsx, src/__tests__/render/goalsWeighInHistory.render.test.tsx; Go: TestBodyWeightFlow, TestBodyWeightOwnership, TestBodyWeightValidation, TestBodyWeightBandMatchesTheApp, TestBodyWeightRejectsAbsurdValuesAndUnits in backend/tests/goals/goals_test.go.
2. Read Apple Health body mass through the app's existing HealthKit module when the user has allowed it, no new permission screen.
   DONE and tested. src/lib/data/useHealthBodyMass.ts:12 reads the last 90 days through getHealthProvider().readBodyMass only while the Apple Health setting is on; src/lib/data/weightProgress.ts:77 merges it into the trend; the real provider reads HealthKit at src/lib/health/appleHealthProvider.ts:49 and src/lib/health/appleHealth.ts:71. No permission screen was added. Tests: src/__tests__/render/goalsProgressHealth.render.test.tsx (off by default, not granted, failed read, logged weight over a Health sample), src/__tests__/bodyWeightPoints.test.ts, src/lib/health/appleHealthProvider.test.ts, src/lib/health/healthKitModule.test.ts, src/lib/health/mockProvider.test.ts. Not run on a device.
3. A pure function bodyProgressInputs in src/lib/body/progress.ts that takes start weight, latest weight, target weight, sex, height, age, body type and recent training volume and returns bodyFat and muscle values clamped 0 to 1, with unit tests.
   DONE and tested. src/lib/body/progress.ts:53, all eight inputs in BodyProgressInput (line 15), every value through clamp01, null without start weight, height or age. Tests: src/__tests__/bodyProgressInputs.test.ts (14 cases, including "every value is clamped 0 to 1"); weightEnds also in src/__tests__/bodyWeightChange.test.ts.
4. Do not draw anything; the 3D project will consume bodyProgressInputs.
   DONE, NOT TESTED. A search of src shows nothing outside tests imports bodyProgressInputs; src/lib/data/bodyWeightChange.ts imports only weightEnds; progress.ts imports types only. No test fails if a screen starts drawing from it. Leftover: one small guard test (progress.ts imports no React or drawing code, and no screen or component imports bodyProgressInputs).

Tests run this round: 13 Jest files, 147 of 147 tests passed (the 13 files named above plus src/__tests__/render/goalsProgress.render.test.tsx and goalsProgressChange.render.test.tsx); Go -race: lume/backend/internal/goals ok, lume/backend/tests/goals ok, the five TestBodyWeight tests pass.

Result: items 1 to 3 DONE and tested, item 4 DONE without a test. Status PARTIAL until the item 4 guard test exists. Device check of Log weight stays in OWNER_CHECKS_phase4.md (Row 39).
Row 39 follow-up round 572 (11 Dec 2026): BUILT. Item 4 now has a guard, src/__tests__/bodyProgressNoDrawing.test.ts (fails when a screen uses bodyProgressInputs or progress.ts imports react-native or src/components/body). Mutation checks, each file restored byte for byte: item 1, saveWeighIn without api.bodyWeight.create fails 12 tests in weighIns.test.ts and goalsLogWeight.render.test.tsx; item 2, no Health merge in weightProgress.ts fails 4 of 10 in goalsProgressHealth.render.test.tsx; item 3, no clamp in progress.ts fails 1 of 19 in bodyProgressInputs.test.ts. After restore: 11 Jest files, 130 of 130 tests pass; tsc 0 errors; Go -race tests/goals and internal/goals ok.
