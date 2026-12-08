HANDOVER: loop/phase4, Rows 11 and 41

Built
- Row 11 (HealthKit) is BUILT, owner check pending.
  - Read only: steps, active energy, body mass, workouts, walking and running distance. No write type, no background delivery.
  - Bridge: @kingstinct/react-native-healthkit 16.2.0 plus react-native-nitro-modules 0.37.2, connected at app start in src/app/_layout.tsx.
  - Settings switch (src/app/profile/index.tsx) shows only when HealthKit is available. On asks permission first; off calls resetRequested. Sign-out also clears the requested status (src/lib/auth/resetRegistry.ts).
- Row 41 (brand assets) stays PARTIAL.
  - Done: Strava logo; Apple Health card on Connected apps (unavailable, not connected, connected); plain "Connect with Strava" button; "Powered by Strava" label in gym history.
  - Backend: GET /api/gym/sessions now returns strava (true when strava_activity_id is set).
- Latest full run: tsc 0 errors; Jest 664 suites and 5693 tests passing.

In progress
- Nothing half-built. Next task: put the official Connect with Strava button file on the Strava card, once Isa downloads it.

Key files
- Health: src/lib/health/ (types.ts, appleHealth.ts, appleHealthProvider.ts, healthKitModule.ts, mockProvider.ts, index.ts).
- Root Jest stand-in for HealthKit: __mocks__/@kingstinct/react-native-healthkit.js.
- Screens: src/app/profile/integrations.tsx, src/app/gym/history.tsx.
- Backend: backend/internal/gym/gym.go, backend/internal/gym/pg.go.
- Docs: HEALTH_BRIDGE.md, BRAND_ASSETS.md, OWNER_CHECKS_phase4.md, PHASE4_ROWS.md.
- English-only list: ENGLISH_ONLY in src/__tests__/localeParity.test.ts.

Decisions and why
- Maintained library, not our own Swift module: Isa's call. react-native-health was rejected as stale (last published 2024).
- Plugin set to NSHealthUpdateUsageDescription false and background false, to stay read only.
- Read errors become null in appleHealthProvider, not in the adapter, so errors are not caught twice.
- iOS never reports a denied read, so a denial shows as connected with no data.
- No redrawn brand marks: missing official files are owner checks.
- The Health purpose text lives in app.json, so it is not an ENGLISH_ONLY entry; it is English only for now.

Gotchas and open problems
- Use Node 22 via nvm; the default shell is Node 24.
- Go Postgres tests need LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable.
- Existing dev builds lack the native module. Run npx expo prebuild --clean and make a new build; HealthKit must be enabled on the app ID first.
- No device check has been done for Health.
- If the permission request fails, setAppleHealth(true) still turns the setting on.
- WHOOP sessions have no flag or label yet (whoop_workout_id exists in the database).
- Owner checks pending: WHOOP and Apple Health brand files (terms or licence), and the Strava button zip.
- SUBMISSION_READINESS.md section 6 has a stale ios/ warning.
- Purpose text and new strings have no es or fr yet.
- The settingsAppleHealth render test sometimes prints a console block on first run.