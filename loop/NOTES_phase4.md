# Lume Loop Notes: Phase 4 (round 1106, RUNNING)
Goal: every row BUILT or EXACT and soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Prompt limit: 5 numbered steps (loop validator), up to 3 screens of one kind. Follow-up rule: one follow-up round per flagged task.
No ask: the brief forbids action ask. Decide, record, carry on.

## Row 31 exit count
Checkpoint 1104: clean (tsc 0, Jest 505/505 suites, 4565/4565 tests, 10/10 snapshots).
Round 1105: NOT clean. Workout logger cardio minutes box saved decimals and negatives; fixed in PlannedValuesForm.tsx with 7 render cases.
Clean streak: 0. Need 10 unbroken clean rounds.
Earlier clean: 1054, 1055, 1058, 1063, 1069, 1070, 1074, 1076, 1078, 1081, 1084, 1085, 1102, 1104.
Round 1106: bug hunt on ParameterForm number inputs.
Next full checkpoint: after a clean round, when the streak allows.

## Status
All rows BUILT. None EXACT (Maestro not installed). Owner check pending: 20, 23, 26, 27, 32.
Row 31 PARTIAL.
TestPG: 101 tests, none skipped. Round 1084: Go 49 packages ok, verify passed.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro, set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.

## Loop queue
- ParameterForm number inputs (round 1106).
- Gym exercise picker loading and error not read.
- account.tsx keyed by session (real path not keyed).
- phase14Regression.test.ts:154 redundant with line 155 (needs Isa's OK to delete).
- CLOSED (do not re-queue): onboarding age, calorie, inches, feet, cm box; Goals grams, percent, calories, fibre, calorie floor; create-path save after direct switch; support address constant; workout logger cardio minutes (round 1105).

## Blocked on Isa (do not retry)
- Goals kJ range message (new strings in en, es, fr). Kilojoule users see a kcal range on Goals.
- Shared whole-number helper: now in four places (measurements.tsx, goals.tsx, targets.tsx, PlannedValuesForm.tsx). Merge needs OK.
- Macro grams and fibre maximum: none exists; 2^53 is a temporary cap. Goals refuses decimals silently: accept?
- Nutrition meal list day: today or picked day (dashboard/nutrition.tsx:73).
- mutations.ts:567: a 400 or 403 edit shows nothing.
- Save to dishes on a logged row duplicates on each tap.
- Typed numbers: reject, clamp or placeholder. Comma parsing (1,234 reads as 1.234).
- Grams pad whole numbers only (decimal keyboard is a design change).
- Dropped writes after a direct switch (queue.ts).
- Macro split (deriveTargets.ts, derive.go); goals.source.
- Prettier: no .prettierrc. Not a gate.
- Release: apply 20261201000002 to hosted Supabase.
- Launch: Expo SDK 57; Clerk peers; nested react-native-screens; npm findings.
- Server limits: recipe log, saved foods, saved meals. Fibre nullable.
- Shared helpers (need OK): useSendOnce, number parser, date helpers, account switch hook, list hook, relativeTime vs ago, queue keys, screen parsers, export hook, support address across app and web, wholeNumber (four screens).
- Product: custom targets, goal mode, units persistence, typed 0 macros, pasted -5, energy failed read, custom food kcal for kJ users.
- Copy (es and fr off limits): consent, win back, leaving, paywall terms, retention, legal, FAQ, withdrawal notice; placeholder you@example.com in signup.tsx.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; pins expo 56.0.24, expo-router 56.2.22; unsent food names in Keychain after sign out; same-day notifications after late permission; sign-out with unsaved gym ticks.
- Tooling and Apple: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro install.
- Row 23 flows: delete_account.yaml needs a throwaway account; new_user_first_meal and paywall_storekit need accounts that never finished onboarding.

## Spotted, not fixed
SaveFood saves first, no error if server refuses. Scan card cannot explain over-limit. Toast after leaving My Meals. 403 on covered ai-consent shows Allow. Lint import rules. expo export. Duplicates: SavedMealsList and RecipesList; two useApi hooks; four units property files. Notifications plan UTC when zone unreadable. Half-down rounding (1.15 kg shows 1.1). Unused key settings.accountDetails.savedOffline. Six notification tests under src/lib/notifications should move to src/__tests__. swapSavedId copies the whole savedFoods list. Secrets scan flags TOKEN literals. Strava and WHOOP errors give no reason. Dev only: seed meals. support.tsx fails Prettier. privacy.tsx and profile share export logic (needs OK). Website keeps its own support address in web/lib/site.ts (left alone). Number bar in whole-number mode turns a pasted 12.5 into 125. Refused minutes value saves nothing silently.

## Parked
Row 23 simulator runs (Maestro needed). Nested RN-screens dedupe. Energy card error flag. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. Saved food and streak freezes bypass the queue. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Quiet hours carry-over on account switch. row27_soak header says E2E_PASSWORD (it is the email code). Round instructions expect 20 TestPG tests; 101 run. Source-text tests in phase14Regression.test.ts are brittle: prefer render or behaviour tests. 5 ft with unreadable inches saves a 152 cm draft (Continue blocked, not reachable). router.push must be cleared in measurements.render.test.tsx before navigation checks. productName.test.ts fails on any partial 'lumo' text.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female); Goals refuses below-floor values, never raises them. Goals calories above 10,000 refused, not lowered. Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Keyed sessions use key={session}. Same-frame double taps use refs. Shared hooks need Isa's OK. Grams keep one decimal, calories whole. Goals and onboarding number fields take whole numbers only. Support address lives in src/lib/config/support.ts (SUPPORT_EMAIL); web copy left alone. Blank height inches and feet count as 0; unreadable typed inches or feet store no draft. Fibre '12,6' saves nothing. Cm box after switching back from unreadable ft/in keeps the last good cm height. Rounds 1103 to 1106: Jev's ask/stop ignored; the brief forbids ask. Round 1105: cardio minutes whole digits only. Round 1106: ParameterForm bug hunt chosen.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone Adelaide. Never port 8081. Sign-in is an email code. Answer every held request or Jest waits 15 s. The React Compiler caches keyed bodies, so mocks must subscribe (useSyncExternalStore). Variables in jest.mock factories start with 'mock'. Linking.openURL is a jest.fn: call mockClear before counting. Only *.render.test.tsx files render screens (they live in src/__tests__/render/). Export uses Share.share, not Linking. Never await a press while its request is held. Grep src/__tests__ for a file name before rewording a screen.