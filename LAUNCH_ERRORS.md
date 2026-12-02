# Launch errors (row 32)

Step 1 of 4: capture only, nothing fixed. Captured 2026-12-03 03:13 ACDT on branch loop/phase4, Node v22.23.5, in the repo root.

Status for every item below: OPEN (step 1 records them; fixing starts in step 2).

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
2. expo-doctor, app.json and app.config.js: `✖ Check Expo config for common issues` / `You have an app.json file in your project, but your app.config.js is not using the values from it.`
3. expo-doctor, package.json (not listed): `✖ Check that required peer dependencies are installed` / `Missing peer dependency: expo-auth-session` / `Required by: @clerk/clerk-expo`
4. expo-doctor, package.json (not listed): `Missing peer dependency: react-dom` / `Required by: @clerk/clerk-expo`
5. expo-doctor, package.json (not listed): `Missing peer dependency: expo-constants` / `Required by: expo-router`
6. expo-doctor, node_modules: `✖ Check that no duplicate dependencies are installed` / `Found duplicates for expo-linking:` / `expo-linking@56.0.14 (at: node_modules/expo-linking)` / `expo-linking@57.0.4 (at: node_modules/expo-auth-session/node_modules/expo-linking)`
7. expo-doctor, node_modules: `Found duplicates for expo-web-browser:` / `expo-web-browser@56.0.5 (at: node_modules/expo-web-browser)` / `expo-web-browser@57.0.2 (at: node_modules/expo-auth-session/node_modules/expo-web-browser)`
8. expo-doctor, node_modules: `Found duplicates for expo-application:` / `expo-application@56.0.3 (at: node_modules/expo-application)` / `expo-application@57.0.2 (at: node_modules/expo-auth-session/node_modules/expo-application)`

## Group 2

9. expo-doctor, node_modules: `Found duplicates for expo-constants:` / `expo-constants@56.0.27 (at: node_modules/expo-constants)` / `expo-constants@57.0.7 (at: node_modules/expo-auth-session/node_modules/expo-constants)`
10. expo-doctor, package.json line 12: `✖ Check for Expo SDK versions affected by Hermes V1 regressions` / `This project uses Hermes V1 with expo@56.0.17, which is affected by a known memory regression.` / `Detected Hermes V1 250829098.0.10 from React Native. Hermes V1 250829098.0.15 and earlier are affected by this regression; 250829098.0.16 is the first version that contains the fix.`
11. expo-doctor, package.json line 49: `✖ Check that packages match versions required by installed Expo SDK` / `❗ Major version mismatches` / `@types/jest  expected 29.5.14  found 30.0.0`
12. expo-doctor, package.json line 41: `⚠️ Minor version mismatches` / `react-native-screens  expected ~4.26.0  found 4.25.2`
13. expo-doctor, package.json line 10: `🔧 Patch version mismatches` / `@expo/ui  expected ~56.0.26  found 56.0.18`
14. expo-doctor, package.json line 12: `expo  expected ~56.0.24  found 56.0.17`
15. expo-doctor, package.json line 13: `expo-blur  expected ~56.0.4  found 56.0.3`
16. expo-doctor, package.json line 19: `expo-image  expected ~56.0.13  found 56.0.11`

## Group 3

17. expo-doctor, package.json line 20: `expo-linking  expected ~56.0.19  found 56.0.14`
18. expo-doctor, package.json line 23: `expo-router  expected ~56.2.22  found 56.2.11`
19. expo-doctor, package.json line 26: `expo-sharing  expected ~56.0.27  found 56.0.23`
20. expo-doctor, package.json line 27: `expo-splash-screen  expected ~56.0.16  found 56.0.14`
21. expo-doctor, package.json line 29: `expo-symbols  expected ~56.0.7  found 56.0.6`
22. expo-doctor, package.json line 30: `expo-web-browser  expected ~56.0.6  found 56.0.5`
23. expo-doctor, package.json line 55: `jest-expo  expected ~56.0.6  found 56.0.5` / `13 packages out of date.`
24. Metro, request URL (HTTP 404 for `index.bundle?platform=ios&dev=true`; see the notes): `UnableToResolveError` / `Unable to resolve module ./index from /Users/mohammedisa/Development/projects-app/LumeAI/.:` / `None of these files exist:` / `* index(.ios.ts|.native.ts|.ts|.ios.tsx|.native.tsx|.tsx|.ios.mjs|.native.mjs|.mjs|.ios.js|.native.js|.js|.ios.jsx|.native.jsx|.jsx|.ios.json|.native.json|.json|.ios.cjs|.native.cjs|.cjs|.ios.scss|.native.scss|.scss|.ios.sass|.native.sass|.sass|.ios.css|.native.css|.css)` / `* index`
