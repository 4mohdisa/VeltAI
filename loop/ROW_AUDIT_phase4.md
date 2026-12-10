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
