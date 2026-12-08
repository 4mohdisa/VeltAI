HANDOVER: loop/phase4, Rows 11, 41 and 31 (soak rounds 196 to 204)

Built
- Row 41 (brand assets): BUILT. Only owner checks remain: Strava button zip, WHOOP terms and logo files, Apple artwork licence.
- Row 11 (HealthKit): BUILT, owner device check pending. A failed or refused permission request now leaves the setting off and shows "Couldn't connect Apple Health."
- Row 31 (soak): status unchanged. Fixes this session:
  - Gym: logging today no longer drops other sessions dated today (for example a Strava import).
  - Goals: Set my own is off until a recommendation exists, so no zero target is stored.
  - Goals: the calorie range message is in the typed unit (new en-only string goals.caloriesRange).
  - Goals: a custom target under the floor is raised when the profile's sex changes.
  - Goals: kJ targets are checked against the band before rounding.
- Last full run (round 201): tsc 0 errors; Jest 664 suites, 5700 tests passing. Later rounds ran targeted suites only.

In progress
- Nothing half-built. Next: a full checkpoint (tsc and full Jest).

Key files
- Health: src/lib/health/index.ts (setAppleHealth), appleHealth.ts, src/app/profile/index.tsx, integrations.tsx.
- Gym: src/lib/data/gymStore.ts, src/app/gym/history.tsx.
- Goals: src/app/profile/goals.tsx, src/lib/settings/store.ts, src/lib/onboarding/deriveTargets.ts (the only floor values).
- Tests: src/__tests__/stores.test.ts; src/__tests__/render/goalsCalorieFloor, goalsNeedsMeasurements, integrationsAppleHealth, settingsAppleHealth, integrationsAccountSwitch; ENGLISH_ONLY in src/__tests__/localeParity.test.ts.
- Docs: OWNER_CHECKS_phase4.md (Row 11 is one 11-step checklist), SUBMISSION_READINESS.md section 6, PHASE4_ROWS.md.

Decisions and why
- setAppleHealth throws on failure, so both screens show their existing error.
- A tap on Don't Allow still shows Connected with no data: iOS never reports a denied read. The owner check says so.
- The sex-change rule is a userStore subscription in settings/store.ts, custom mode only, using withCalorieFloor. Recommended targets are already floored.
- Blocking Set my own with no measurements avoids inventing a target. Isa has not confirmed this.
- New strings stay en only (Isa's 25 Nov override).

Gotchas and open problems
- Use Node 22 via nvm; Jest needs TZ=Australia/Adelaide. Go tests need LUME_TEST_DATABASE_URL.
- The loop script edits loop/NOTES_phase4.md and loop/DECISIONS_LOG.md.
- ios/ on disk is stale (no HealthKit): run npx expo prebuild --clean before any local build.
- Strava and WHOOP imports do not count toward the streak. WHOOP sessions have no label (post launch).
- Sessions queued offline can sit above newer ones until synced. History loads at most 200 sessions.
- A raised custom target changes without notice and the macros are not adjusted.
- 6,277 kJ saves as 1,500 kcal and shows as 6,276.
- PHASE4_ROWS.md Row 11 says "purpose strings in all languages"; they are en only.
- Set my own is also off while the goals read is loading or failed for a user with no measurements.