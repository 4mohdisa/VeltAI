# Apple Health bridge (Row 11)

Lume reads Apple Health through **`@kingstinct/react-native-healthkit` 16.2.0**, with its peer **`react-native-nitro-modules` 0.37.2**. Isa decided on 9 Dec 2026 to use a maintained library, not a Swift module of our own.

## Why this package

- It supports the app's stack: Expo SDK 56 and React Native 0.85.3 (peer range `react-native >=0.79`, `react >=19`).
- It is maintained (last published October 2026) and ships an Expo config plugin that adds the HealthKit entitlement and the purpose text, so no hand-edited `ios/` files are needed.
- The alternative, `react-native-health` 1.19.0, was last published in October 2024 and has no plugin option to leave out the write purpose text.

## How it is wired

- `app.json` plugins: `@kingstinct/react-native-healthkit` with
  - `NSHealthShareUsageDescription`: "Lume reads your steps, active energy, body weight and workouts to show them in your plan. Lume never writes to Health."
  - `NSHealthUpdateUsageDescription: false`: no write purpose text, because the app never writes.
  - `background: false`: no background delivery entitlement, because the app only reads while open.
  The plugin adds the `com.apple.developer.healthkit` entitlement.
- `src/lib/health/healthKitModule.ts` adapts the library to the `NativeHealthModule` seam in `appleHealth.ts`. It asks to read only: StepCount, ActiveEnergyBurned, BodyMass, Workout and DistanceWalkingRunning. `src/app/_layout.tsx` connects it at start (`connectHealthKit`).
- `getHealthProvider` uses HealthKit only while the Apple Health setting is on and HealthKit is available. The Settings switch is hidden when HealthKit is not available.
- Read errors become no data in `appleHealthProvider.ts`.
- Under Jest, `__mocks__/@kingstinct/react-native-healthkit.js` stands in for the library (Health unavailable); `src/lib/health/healthKitModule.test.ts` mocks it per test.

## Notes

- The purpose text is English only. It lives in `app.json`, not in the i18n JSON, so the ENGLISH_ONLY list in `localeParity.test.ts` (i18n keys) does not apply. `src/lib/i18n/infoPlist/es.json` and `fr.json` have no Health entry, so iOS shows the English text in Spanish and French until Isa adds translations.
- The library is native: any existing development build must be rebuilt (`npx expo prebuild --clean`, then a new build) before Health works or the app starts with this change.
- Device checks are in OWNER_CHECKS_phase4.md, Row 11. None have been run.

## Node 22 install check (9 Dec 2026)

`npm ci` under Node v22.23.5 (npm 10.9.9) installed from the lock file with no change to `package-lock.json`: no dependency moved. Installed versions match the lock file: `@kingstinct/react-native-healthkit` 16.2.0 and `react-native-nitro-modules` 0.37.2. The packages were first added under Node 24.16.0; the lock file is the same under Node 22.
