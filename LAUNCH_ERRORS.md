# Launch errors (row 32)

Step 1 of 4: capture only, nothing fixed. Captured 2026-12-03 03:13 ACDT on branch loop/phase4, Node v22.23.5, in the repo root.

Status: step 1 recorded every item as OPEN. Step 2 (round 925) results are in the Step 2 section and on each Group 1 item.

## Commands

| Source | Command | Result | Errors and warnings |
| --- | --- | --- | --- |
| tsc | `npx tsc --noEmit` | exit 0 | 0 |
| lint | `npm run lint -- --max-warnings 0` (runs `expo lint src scripts --max-warnings 0`; eslint.config.js disables no rule; import rules on: `import/no-unresolved` and `import/namespace` are errors, checked with `npx eslint --print-config`) | exit 0 | 0 |
| expo-doctor | `npx expo-doctor` (expo-doctor@1.21.9) | exit 1, 16 of 22 checks passed, 6 failed | 23 (items 1 to 23) |
| export | `npx expo export --platform ios --output-dir /tmp/lume-launch/export` | exit 0, one iOS Hermes bundle (10 MB) | 0 |
| Metro | `CI=1 npx expo start --port 8082`, then `curl 'http://localhost:8082/index.bundle?platform=ios&dev=true'` | HTTP 404 | 1 (item 24) |
| Metro | same server, `curl 'http://localhost:8082/node_modules/expo-router/entry.bundle?platform=ios&dev=true'` | HTTP 200, "iOS Bundled 2001ms node_modules/expo-router/entry.js (1219 modules)" | 0 |

Notes:
- Metro ran on port 8082 because a Metro server was already running on 8081 (`expo start --port 8081`, PID 71538, up about 18 hours, not started by this round). It was left running. The 8082 server was stopped after the capture; no process listens on 8082.
- The app's entry is `"main": "expo-router/entry"` (package.json line 3) and the repo has no `index` file, so the `index.bundle` URL cannot resolve (item 24). The entry bundle the app loads built with no error or warning.
- The Simulator launch is parked to row 23 (Isa's override); it was not opened.
- `npx expo-doctor` also printed `npm warn exec The following package was not found and will be installed: expo-doctor@1.21.9`, which is about fetching the tool, not about the app; it is not counted.

## Group 1

1. expo-doctor, app.json line 10: `✖ Check Expo config (app.json/ app.config.js) schema` / `Field: newArchEnabled - Additional property "newArchEnabled" is not allowed.`
   - FIXED (925): removed `newArchEnabled` from app.json. app.config.js never set it; SDK 56 always runs the New Architecture, so no copy is kept.
2. expo-doctor, app.json and app.config.js: `✖ Check Expo config for common issues` / `You have an app.json file in your project, but your app.config.js is not using the values from it.`
   - FIXED (925): app.config.js now builds on the `config` Expo passes in (app.json's values) instead of re-requiring app.json; app.json stays the single source. The onboardingContract test passes `{ config }` the same way.
3. expo-doctor, package.json (not listed): `✖ Check that required peer dependencies are installed` / `Missing peer dependency: expo-auth-session` / `Required by: @clerk/clerk-expo`
   - OPEN: needs Isa. Installing expo-auth-session is a Clerk peer decision (the copy npm nests is SDK 57).
4. expo-doctor, package.json (not listed): `Missing peer dependency: react-dom` / `Required by: @clerk/clerk-expo`
   - OPEN: needs Isa. Clerk peer dependency, same decision as item 3.
5. expo-doctor, package.json (not listed): `Missing peer dependency: expo-constants` / `Required by: expo-router`
   - FIXED (925): `npx expo install expo-constants` added `"expo-constants": "~56.0.27"` to dependencies; `require.resolve('expo-constants')` resolves.
6. expo-doctor, node_modules: `✖ Check that no duplicate dependencies are installed` / `Found duplicates for expo-linking:` / `expo-linking@56.0.14 (at: node_modules/expo-linking)` / `expo-linking@57.0.4 (at: node_modules/expo-auth-session/node_modules/expo-linking)`
   - OPEN: the SDK 57 copy is nested under expo-auth-session; it goes away with the item 3 decision (needs Isa).
7. expo-doctor, node_modules: `Found duplicates for expo-web-browser:` / `expo-web-browser@56.0.5 (at: node_modules/expo-web-browser)` / `expo-web-browser@57.0.2 (at: node_modules/expo-auth-session/node_modules/expo-web-browser)`
   - OPEN: same cause as item 6 (needs Isa).
8. expo-doctor, node_modules: `Found duplicates for expo-application:` / `expo-application@56.0.3 (at: node_modules/expo-application)` / `expo-application@57.0.2 (at: node_modules/expo-auth-session/node_modules/expo-application)`
   - OPEN: same cause as item 6 (needs Isa).

## Step 2 (round 925)

Kept: app.json is the one source for static config; app.config.js only adds `extra.gitSha` and `extra.gitDirty`.

Also done in this round, as asked (these items sit in Groups 2 and 3 below):
- FIXED item 11: `@types/jest` set to exactly `29.5.14` in devDependencies; package-lock.json updated by npm install.
- FIXED items 13 to 23 (the 11 patch mismatches), applied with `npx expo install`: @expo/ui ~56.0.26, expo ~56.0.24, expo-blur ~56.0.4, expo-image ~56.0.13, expo-linking ~56.0.19, expo-router ~56.2.22, expo-sharing ~56.0.27, expo-splash-screen ~56.0.16, expo-symbols ~56.0.7, expo-web-browser ~56.0.6, jest-expo ~56.0.6.
- Item 12: see the Step 2 follow-up.

expo-doctor at the row 32 closing check (round 929, expo-doctor@1.21.9): 19 of 22 checks passed, 3 failed (was 16 of 22 in step 1). Still failing, all parked for Isa: Clerk peer dependencies (items 3, 4), duplicates (items 6 to 9 and the nested react-native-screens 4.30.1 copy), Hermes V1 regression (item 10, on expo@56.0.24).

## Step 2 follow-up (round 925)

- FIXED item 12: `npx expo install react-native-screens` set package.json to `~4.26.0`; 4.26.2 is installed at the top level.
- FIXED (round 1453), nested react-native-screens copy: `npm ls react-native-screens` still shows `react-native-screens@4.30.1` under expo-router@56.2.22. Why: expo-router lists it as a direct dependency (`^4.26.0`). npm nested 4.30.1 there while the top-level copy was 4.25.2 (outside that range), and npm keeps the existing lockfile entry (`node_modules/expo-router/node_modules/react-native-screens` in package-lock.json) after the top-level copy moved into range. 4.26.2 now satisfies `^4.26.0`, so a dedupe should remove it; not run in this round.
- OPEN, npm vulnerabilities: `npm install` reports 35 vulnerabilities (22 moderate, 12 high, 1 critical). Rerun with `npm audit` to list them. `npm audit fix` was not run.
- OPEN, Clerk version (needs Isa): the brief pins `@clerk/clerk-expo` 2.20.4, the installed version is 2.19.42, and package.json has `^2.19.31`. Left unchanged.

## Group 2

9. expo-doctor, node_modules: `Found duplicates for expo-constants:` / `expo-constants@56.0.27 (at: node_modules/expo-constants)` / `expo-constants@57.0.7 (at: node_modules/expo-auth-session/node_modules/expo-constants)`
   - PARKED (926): the 57.0.7 copy is nested under expo-auth-session (Clerk peer, items 3 and 4); removing it needs a peer dependency decision from Isa. The top-level copy is 56.0.27.
10. expo-doctor, package.json line 12: `✖ Check for Expo SDK versions affected by Hermes V1 regressions` / `This project uses Hermes V1 with expo@56.0.17, which is affected by a known memory regression.` / `Detected Hermes V1 250829098.0.10 from React Native. Hermes V1 250829098.0.15 and earlier are affected by this regression; 250829098.0.16 is the first version that contains the fix.`
   - PARKED (926): needs Expo SDK 57 (expo@57.0.9 or React Native 0.86.2); still affected on expo@56.0.24. Isa's call.
11. expo-doctor, package.json line 49: `✖ Check that packages match versions required by installed Expo SDK` / `❗ Major version mismatches` / `@types/jest  expected 29.5.14  found 30.0.0`
   - FIXED (925): package.json devDependencies `"@types/jest": "29.5.14"`; 29.5.14 installed.
12. expo-doctor, package.json line 41: `⚠️ Minor version mismatches` / `react-native-screens  expected ~4.26.0  found 4.25.2`
   - FIXED (925): package.json now `~4.26.0` (4.26.2 installed); the nested 4.30.1 copy under expo-router stays OPEN, see the Step 2 follow-up.
13. expo-doctor, package.json line 10: `🔧 Patch version mismatches` / `@expo/ui  expected ~56.0.26  found 56.0.18`
   - FIXED (925): `~56.0.26`; 56.0.26 installed.
14. expo-doctor, package.json line 12: `expo  expected ~56.0.24  found 56.0.17`
   - FIXED (925): `~56.0.24`; 56.0.24 installed.
15. expo-doctor, package.json line 13: `expo-blur  expected ~56.0.4  found 56.0.3`
   - FIXED (925): `~56.0.4`; 56.0.4 installed.
16. expo-doctor, package.json line 19: `expo-image  expected ~56.0.13  found 56.0.11`
   - FIXED (925): `~56.0.13`; 56.0.13 installed.

## Group 3

17. expo-doctor, package.json line 20: `expo-linking  expected ~56.0.19  found 56.0.14`
   - FIXED (925): `~56.0.19`; 56.0.19 installed.
18. expo-doctor, package.json line 23: `expo-router  expected ~56.2.22  found 56.2.11`
   - FIXED (925): `~56.2.22`; 56.2.22 installed.
19. expo-doctor, package.json line 26: `expo-sharing  expected ~56.0.27  found 56.0.23`
   - FIXED (925): `~56.0.27`; 56.0.27 installed.
20. expo-doctor, package.json line 27: `expo-splash-screen  expected ~56.0.16  found 56.0.14`
   - FIXED (925): `~56.0.16`; 56.0.16 installed.
21. expo-doctor, package.json line 29: `expo-symbols  expected ~56.0.7  found 56.0.6`
   - FIXED (925): `~56.0.7`; 56.0.7 installed.
22. expo-doctor, package.json line 30: `expo-web-browser  expected ~56.0.6  found 56.0.5`
   - FIXED (925): `~56.0.6`; 56.0.6 installed.
23. expo-doctor, package.json line 55: `jest-expo  expected ~56.0.6  found 56.0.5` / `13 packages out of date.`
   - FIXED (925): devDependencies `~56.0.6`; 56.0.6 installed.
24. Metro, request URL (HTTP 404 for `index.bundle?platform=ios&dev=true`; see the notes): `UnableToResolveError` / `Unable to resolve module ./index from /Users/mohammedisa/Development/projects-app/LumeAI/.:` / `None of these files exist:` / `* index(.ios.ts|.native.ts|.ts|.ios.tsx|.native.tsx|.tsx|.ios.mjs|.native.mjs|.mjs|.ios.js|.native.js|.js|.ios.jsx|.native.jsx|.jsx|.ios.json|.native.json|.json|.ios.cjs|.native.cjs|.cjs|.ios.scss|.native.scss|.scss|.ios.sass|.native.sass|.sass|.ios.css|.native.css|.css)` / `* index`
   - DOCUMENTED, not fixed (927): the 404 comes from the request URL, not the app; package.json `"main": "expo-router/entry"` and no `index` file exists. Correct URL: `http://localhost:<port>/node_modules/expo-router/entry.bundle?platform=ios&dev=true` (HTTP 200 in step 1).

Group 3 summary (round 927): 7 FIXED (items 17 to 23), 0 PARKED, 1 DOCUMENTED (item 24, a request URL issue with no app change needed).

## Round 1453: launch crash

25. Simulator launch (iPhone 17 Pro, iOS 26.5), red screen: `Uncaught Error: Tried to register two views with the same name RNSScreen`, from `src/components/navigation/BottomSheet.tsx:22` (its `react-native-screens` import) via `NotificationPriming.tsx` and the root `_layout.tsx`.
   - Cause: two copies of react-native-screens in the bundle, 4.26.2 at the top level and 4.30.1 nested at `node_modules/expo-router/node_modules/react-native-screens` (left in package-lock.json after expo-router moved to 56.2.22 in round 925). The native build was also stale (RNScreens 4.25.2).
   - FIXED (1453, local dependency dedupe decided by Isa): the nested entry was removed from package-lock.json and from node_modules, leaving one copy, 4.26.2. That is the only version both the SDK (`bundledNativeModules.json`: `~4.26.0`) and expo-router (`^4.26.0`) accept, so package.json stays `~4.26.0`. `npm ls react-native-screens` shows `4.26.2 deduped` under expo-router. No package was added. `pod update --no-repo-update` in ios/ (git ignored) brought the native pods up to node_modules (RNScreens 4.26.2, ExpoModulesCore 56.0.27); the Debug build succeeded and the app launches to Sign in, with no `two views with the same name` error in the Metro output or the simulator log.
   - OPEN: `npm install --dry-run` lists 43 optional packages for other platforms (lightningcss, @unrs/resolver-binding, @sentry/cli for Linux, Windows, Android and wasm) missing from package-lock.json. This predates round 1453; a plain `npm install` would add them to the lock file. `npm dedupe` was not run, since it would add 52 packages and change jest internals.
   - OPEN: Metro warns `Require cycle: src/lib/data/hooks.ts -> src/lib/data/mutations.ts -> src/lib/data/hooks.ts`.
   - FIXED (round 1458): the food hydrators (`hydrateFoodLog`, `hydrateSavedFoods` and their merge helpers) and `bodyFromOnboarding`/`planFromGoals` moved unchanged from src/lib/data/hooks.ts into src/lib/data/mutations.ts, so mutations.ts no longer imports hooks.ts; hooks.ts re-exports them for existing callers. Files: src/lib/data/hooks.ts, src/lib/data/mutations.ts, src/lib/data/foodStore.ts (comment). Passing: `npx tsc --noEmit` (exit 0), `npx eslint src/lib/data/hooks.ts src/lib/data/mutations.ts src/lib/data/foodStore.ts --max-warnings 0` (exit 0), `npx jest --ci` on the 131 test files that import these modules (1,245 passed), and a static import walk from mutations.ts finds no runtime path back to hooks.ts.
