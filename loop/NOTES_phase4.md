# Lume Loop Notes: Phase 4 (round 1069, RUNNING)
Goal: every row BUILT or EXACT and the soak exit rule met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Prompt limit: the loop enforces 5 numbered steps per prompt (a prompt with 8 was rejected at 1068). Max 3 screens of one kind.

## Row 31 exit count
4 of 10 clean rounds: 1054, 1055 (checkpoint), 1058, 1063 (checkpoint).
Fix or audit rounds, not counted: 1046, 1050, 1052, 1059, 1060, 1061, 1064, 1065, 1067 (keyed-body audit, no change), 1068 (rejected prompt, rewritten).
Checkpoint 1063: tsc 0, Jest 493 suites and 4,460 tests, Go 49 packages ok, verify exit 0.
Round 1069: checkpoint, read only (tsc and full app Jest). Result pending.

## Status
All rows BUILT. None EXACT (Maestro not installed). Owner check pending: 20, 23, 26, 27, 32.
TestPG: 101 tests, none skipped. The old count of 20 is stale.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro, set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.

## Loop queue
- new-template.tsx successful create after a direct switch (test, heldSaveByA).
- Privacy export: B's tap ignored while A's export is open after a direct switch.
- food/detail.tsx draft() rounds grams and calories to whole numbers.
- support.tsx mail address to one config constant.
- account.tsx keyed by session (real path not keyed).

## Blocked on Isa (do not retry)
- Nutrition meal list day: today or picked day (dashboard/nutrition.tsx:73).
- mutations.ts:567: a 400 or 403 edit shows nothing, keeps edited values.
- Save to dishes on a logged row: duplicates on each tap.
- Typed numbers: reject, clamp or placeholder. Comma parsing: 1,234 reads as 1.234.
- Dropped writes after a direct switch (queue.ts): keep or drop?
- Macro split (deriveTargets.ts, derive.go); goals.source (mutations.ts).
- Prettier: no .prettierrc. Add one or drop the check. Not a gate.
- Release: apply 20261201000002 to hosted Supabase.
- Launch: Expo SDK 57; Clerk peers and pin; nested react-native-screens; npm findings.
- Server limits: recipe log, saved foods, saved meals. Fibre nullable.
- Shared helpers (need OK): useSendOnce, number parser, date helpers, account switch hook, list hook, relativeTime vs ago, queue keys, screen parsers.
- Product: custom targets, goal mode, units persistence, typed 0 macros, pasted -5, energy failed read, custom food kcal for kJ users.
- Copy (es and fr off limits): consent, win back, leaving, paywall terms, retention, legal, FAQ, withdrawal notice; placeholder you@example.com in signup.tsx.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; pins expo 56.0.24, expo-router 56.2.22; unsent food names in Keychain after sign out; same-day notifications after late permission; sign-out with unsaved gym ticks.
- Tooling and Apple: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro install.
- Row 23 flows: delete_account.yaml needs a throwaway account; new_user_first_meal and paywall_storekit need accounts that never finished onboarding.

## Spotted, not fixed
SaveFood saves first, no error if the server refuses. Scan card cannot explain over-limit. Toast after leaving My Meals. 403 on covered ai-consent shows Allow. Lint import rules. expo export. Duplicates: SavedMealsList and RecipesList; two useApi hooks; four units property files. Notifications plan UTC when zone unreadable. Half-down rounding (1.15 kg shows 1.1). Unused key settings.accountDetails.savedOffline. Six notification tests under src/lib/notifications should move to src/__tests__. swapSavedId copies the whole savedFoods list. Secrets scan flags 16+ char TOKEN literals. Strava and WHOOP errors give no reason. Dev only: seed meals show until first read. Gym exercise picker loading and error states not read. Queue flush for gym session coming back online not traced. Unicode-digit input shows NaN; MAX_VALUE in lb or kJ shows infinity. support.tsx fails Prettier. Dev builds show seed meals after a store reset.

## Parked
Row 23 simulator runs (Maestro needed). Nested RN-screens dedupe. Energy card error flag. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. Saved food and streak freezes bypass the queue. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Quiet hours carry-over on account switch. row27_soak header says E2E_PASSWORD unused (it is the email code).

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Keyed sessions use key={session}. Same-frame double taps use refs. Shared hooks need Isa's OK. Always name loop/phase4. Prompts max 5 numbered steps (loop enforced).

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone Adelaide. Never port 8081. Sign-in is an email code, not a password. Answer every held request or Jest waits 15 s. The React Compiler caches keyed bodies, so mocks must subscribe (useSyncExternalStore), not rely on tree.update. Variables in jest.mock factories start with 'mock'. Support mail guard test clears mock call counts first. React Native's preset makes Linking.openURL a jest.fn: call mockClear before counting. zsh does not split $VAR into paths.