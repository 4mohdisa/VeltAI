HANDOVER: loop/phase4, Row 31 soak (rounds 205 to 219)

Rows
- Row 31 (soak) is still in progress; its status is unchanged. No row became built this session.
- Rows 11 and 41 stay BUILT, with owner checks pending.

Built this session (Row 31)
- Goals: a custom target raised by a sex change shows an English-only notice (goals.calorieRaised, listed in ENGLISH_ONLY). With measurements, protein, carbs and fat are split again from the new target.
- Goals: the kJ round trip is fixed. A target inside the safe band is stored as unrounded kcal, so 6,277 kJ reads back as 6,277.
- Goals: Reset to recommended with no server row and no measurements now keeps the custom targets instead of storing zeros.
- SegmentedField: a tap on the selected option is ignored. The Goals guards for this were then removed.
- Last full checkpoint (round 218, before the guard removal): tsc 0 errors, Jest 665 suites and 5,720 tests, Go race gate 50 packages ok and 10 with no test files.
- After the guard removal only tsc, the SegmentedField test and goalsPlan were run. A full checkpoint is the next step.

In progress
- Nothing half-built.

Key files
- src/app/profile/goals.tsx
- src/lib/settings/store.ts (setCustomGoals, inBandCalories, resetGoalsToAi, calorieRaised, the sex-change subscription)
- src/lib/goals/derive.ts (deriveGoals takes an optional calorieTarget)
- src/lib/onboarding/deriveTargets.ts (the only floor values: 1500 male, 1200 female, 1500 other)
- src/components/forms/SegmentedField.tsx and SegmentedField.render.test.tsx (the test sits next to the component)
- Tests: src/__tests__/stores.test.ts; src/__tests__/render/goalsCalorieFloor, goalsNeedsMeasurements and goalsPlan; ENGLISH_ONLY in localeParity.test.ts
- Doc: PHASE4_ROWS.md, Row 31 notes (line 43, one long table row)

Decisions and why
- Targets typed in kJ are kept as fractional kcal so they read back as typed. Every display rounds, and custom targets never leave the device.
- The macro split reuses deriveTargets' calorie_target path, so there is no second formula.
- clampCalories stays whole-number, because onboarding and its property test rely on that.

Parked for Isa (unconfirmed)
- Fractional kcal storage for kJ targets.
- Re-splitting macros on a raise.
- The raised notice wording.
- Set my own staying off until there is a recommendation.
- The "reset done" toast still shows when there was nothing to reset to.

Gotchas
- Use Node 22 via nvm and TZ=Australia/Adelaide for Jest. The Go race gate needs LUME_TEST_DATABASE_URL pointing at local lume_test_local. Never use pgrep -fl, because it can print secrets.
- The loop script edits loop/NOTES_phase4.md and loop/DECISIONS_LOG.md.
- The simulator can't run the Goals checks:
  - No EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY is set, so the app runs in local dev auth mode, server reads return 401, and seed users can't sign in.
  - Maestro is not installed and computer use is unavailable.
  - Sex can only change by finishing onboarding.
- ios/ was rebuilt in round 216 and now includes HealthKit. The build follows the Xcode 27 recipe in memory.
- I stopped the old Metro server. My replacement has also stopped, so none is running.
- Jest prints about 209 harmless "API unreachable" warnings.

Not fixed
- Carbs are floored at 0, so with a very high body weight the macros can still miss a raised target.
- Row 11 says "purpose strings in all languages", but they are in English only.
- Strava and WHOOP imports don't count toward the streak.