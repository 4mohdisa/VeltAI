# Lume Loop Notes: Phase 4 (round 1132, RUNNING)
Goal: every row BUILT or EXACT and soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Prompt limit: up to 8 numbered steps, up to 3 screens of one kind. Every prompt names loop/phase4 first. One follow-up per flagged task. No ask.

## Checkpoint counts (updated 1132)
Expected: 510 suites, 4610 tests, 10 snapshots (tsc 0 errors). Go -race 49 packages ok. TestPG 101 run, 0 skipped.

## Row 31 exit count
Clean rounds since last bug: 0 of 10.
Bug rounds: 1126 (servings French decimal in RecipesList, fixed), 1130 (Help rating holds chip 24 h, fixed).
No-bug rounds: 1124, 1125, 1127 (full checkpoint green), 1131 (full checkpoint green, 510 suites, 4610 tests, 10 snapshots).
Rename and render-only rounds (1113, 1116, 1128) do not count.

## Status
All rows BUILT. None EXACT (Maestro not installed). Owner check pending: 20, 23, 26, 27, 32. Row 31 PARTIAL.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro, set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Decide the project Prettier config (in OWNER_CHECKS).
5. Confirm the loop targets the right repo (VeltAI or LumeAI working copy).
6. Decide: should a chip shown today block a Help rating of another feature until tomorrow? (Pinned by feedbackRatingrender test.)

## Loop queue
- 1132 (running): notification settings screen bug read.
- Then: one screen bug read per round, Maestro random runs when available.
- Later: Skeleton stand-ins in older render tests.

## Closed
1131 full checkpoint green. 1130 Help rating no longer holds the chip for 24 h. 1129 lost to a rejected prompt. 1128 rename units.ts group to formatDecimal. 1127 full checkpoint green. 1126 servings French decimal in RecipesList (bug). 1125 Log now screen reader label. 1124 SavedMealsList and RecipesList duplicate review (no bug). 1121 feedback chip and throttle read (no bug). 1119 support screen, gym Finish cardio Duration, gym exercise picker Retry, onboarding and Goals numbers, create-path save, support address, workout cardio minutes, ParameterForm optional numbers, New York DST property file, animation mock useReducedMotion.

## Blocked on Isa (do not retry)
- Whole-number fields accept decimals (duration, cadence, steps, split, cardio ParameterForm). Retried twice, still blocked. Macro grams and fibre have no maximum.
- Goals kJ range says kcal (needs new en string). Goals refuses junk with no message.
- Shared helpers need OK: wholeNumber, useSendOnce, number parser, date helpers, account switch hook, list hook (duplicates in SavedMealsList and RecipesList), relativeTime vs ago, queue keys, screen parsers, export hook, support address (app and web), units helper (recipe kcal uses raw Math.round).
- Nutrition day, mutations.ts:567 edit errors, dish save duplicates per tap.
- Typed numbers: reject, clamp or placeholder. Comma parsing. Dropped writes after direct switch (queue.ts). Macro split (deriveTargets.ts, derive.go). goals.source.
- Expo SDK 57; Clerk peers; nested react-native-screens; npm findings. Server limits (recipe log, saved foods, saved meals). Fibre nullable.
- Product: custom targets, goal mode, units persistence, typed 0 macros, pasted -5, energy failed read, kJ custom food kcal, chip vs Help rating of another feature.
- Copy (es and fr off limits): consent, win back, leaving, paywall terms, retention, legal, FAQ, withdrawal notice, gym duration, signup placeholder.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; pins expo 56.0.24, expo-router 56.2.22; unsent food names in Keychain after sign out; same-day notifications after late permission; sign out with unsaved gym ticks.
- Feedback (14a): 'Ask me for feedback' Settings switch and 'don't ask again' chip control (need copy and UI); es and fr for 29 feedback strings and gymSession.durationRequired.
- Tooling and Apple: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Row 23 flows needing accounts; phase14Regression.test.ts:154 deletion; web/lib/site.ts support address; project Prettier config.
- savedMeals.logName es and fr (English fallback until Isa approves translation).

## Spotted, not fixed
SaveFood saves before server confirms. Scan card cannot explain over-limit. 403 on covered ai-consent shows Allow. Lint import rules. expo export. Duplicates: two useApi hooks, four units files. Recipe kcal uses Math.round, not formatCalories (recipe over 999 shows no separator). Plan uses UTC when zone unreadable. Half-down rounding (1.15 kg shows 1.1). Unused key settings.accountDetails.savedOffline. Notification tests under src/lib/notifications belong in src/__tests__. Secrets scan flags TOKEN literals. Number bar in whole-number mode turns 12.5 into 125. Console noise in many suites (no failures).

## Parked
Row 23 simulator runs (Maestro). Nested RN-screens dedupe. Energy card error flag. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Quiet hours carry-over on account switch. router.push not cleared in measurements.render.test.tsx. productName.test.ts fails on any partial 'lumo' text. Skeleton render tests use a stand-in.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female); Goals refuses below floor, never raises; above 10,000 refused. Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Grams one decimal, calories whole. Goals and onboarding numbers whole only. Support address in src/lib/config/support.ts. Prettier revert chosen (no config). Refused input saves nothing rather than being clamped or rounded. A mailto link never reports whether the email was sent, so support feedback is never cleared. Help rating sets only the rated feature's 30 day hold, never the day-wide prompt time (1130). Jev risk 1.0 to 1.5 is advisory, not a stop reason. Expected checkpoint counts updated to 510 suites, 4610 tests, 10 snapshots (1132).

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. Wrap runs in perl alarm. LUME_TEST_DATABASE_URL on lume_test_local. Timezone Adelaide. Never port 8081. Answer every held request or Jest waits 15 s. Mocks must subscribe (useSyncExternalStore). Variables in jest.mock factories start with 'mock'. Render tests live in src/__tests__/render/. Grep src/__tests__ for a file name before rewording a screen. Do not run prettier --write. Jest runs one time zone per file (docblock). Read the branch from .git/HEAD; never run git.