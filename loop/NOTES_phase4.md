# Lume Loop Notes: Phase 4 (round 1117, RUNNING)
Goal: every row BUILT or EXACT and soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Prompt limit: up to 8 numbered steps and up to 3 screens of one kind (brief override 26 Nov). Every prompt names loop/phase4 first. One follow-up round per flagged task.
No ask: decide, record, carry on.

## Row 31 exit count
Clean checkpoint 1112: tsc 0, Jest 506/506 suites, 4591/4591 tests, 10/10 snapshots.
Clean rounds since 1112: 1114 (property tests), 1115 (New York DST file). Round 1113 rejected. Round 1116 ran the render group only (353/353), not the full suite.
Round 1117 is the full checkpoint. If green, it is clean. Need 10 unbroken clean rounds.

## Status
All rows BUILT. None EXACT (Maestro not installed). Owner check pending: 20, 23, 26, 27, 32.
Row 31 PARTIAL. TestPG: 101 tests, none skipped (confirm in 1117).

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro, set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
(Step limit question answered by brief: 8 steps.)

## Loop queue
- 1117: full checkpoint (tsc, full Jest --ci, Go race, TestPG on lume_test_local).
- Then: diff review for duplicated code, then Maestro random runs when available.
- Later cleanup (no own round): remove Skeleton stand-ins in older render tests.
- CLOSED: gym Finish cardio Duration, gym exercise picker Retry, onboarding and Goals numbers, create-path save, support address, workout cardio minutes, ParameterForm optional numbers, New York DST property file, animation mock useReducedMotion (1116).

## Blocked on Isa (do not retry)
- Whole-number fields accept decimals (duration, cadence, steps, split, ParameterForm cardio). Macro grams and fibre have no maximum; refuse decimals silently?
- Goals kJ range says kcal (needs new en string). Goals refuses junk with no message.
- Shared helpers need OK: wholeNumber (three or four places), useSendOnce, number parser, date helpers, account switch hook, list hook, relativeTime vs ago, queue keys, screen parsers, export hook, support address (app and web).
- Nutrition meal list day: today or picked day. mutations.ts:567: 400 or 403 edit shows nothing. Save to dishes duplicates per tap.
- Typed numbers: reject, clamp or placeholder. Comma parsing (1,234 reads 1.234). Grams pad whole numbers only.
- Dropped writes after direct switch (queue.ts). Macro split (deriveTargets.ts, derive.go). goals.source.
- Expo SDK 57; Clerk peers; nested react-native-screens; npm findings. Server limits: recipe log, saved foods, saved meals. Fibre nullable.
- Product: custom targets, goal mode, units persistence, typed 0 macros, pasted -5, energy failed read, custom food kcal for kJ users.
- Copy (es and fr off limits): consent, win back, leaving, paywall terms, retention, legal, FAQ, withdrawal notice, gym duration message, signup placeholder you@example.com.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; pins expo 56.0.24, expo-router 56.2.22; unsent food names in Keychain after sign out; same-day notifications after late permission; sign-out with unsaved gym ticks.
- Tooling and Apple: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro install.
- Row 23 flows: delete_account.yaml needs a throwaway account; new_user_first_meal and paywall_storekit need accounts that never finished onboarding.
- Wait for Isa: phase14Regression.test.ts:154 redundant with 155 (deletion needs OK). web/lib/site.ts keeps its own support address.

## Spotted, not fixed
SaveFood saves before the server confirms. Scan card cannot explain over-limit. 403 on covered ai-consent shows Allow. Lint import rules. expo export. Duplicates: SavedMealsList and RecipesList, two useApi hooks, four units files. Plan uses UTC when zone unreadable. Half-down rounding (1.15 kg shows 1.1). Unused key settings.accountDetails.savedOffline. Six notification tests under src/lib/notifications belong in src/__tests__. Secrets scan flags TOKEN literals. support.tsx fails Prettier. Number bar in whole-number mode turns 12.5 into 125.

## Parked
Row 23 simulator runs (Maestro). Nested RN-screens dedupe. Energy card error flag. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Quiet hours carry-over on account switch. router.push not cleared in measurements.render.test.tsx. productName.test.ts fails on any partial 'lumo' text. Skeleton render tests use a stand-in.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female); Goals refuses below floor, never raises; above 10,000 refused. Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Grams one decimal, calories whole. Goals and onboarding numbers whole only. Support address in src/lib/config/support.ts. Blank height inches or feet count as 0. ParameterForm sends only plain decimals inside min and max. Gym Finish blocks bad required cardio Duration (en message, nothing sent). Shared hooks need Isa's OK. Round 1116: took Jev's pick (animation mock) over ParameterForm, because the whole-number decimal rule is blocked. Round 1117: step limit is 8 per brief override. Full checkpoint chosen because the full suite had not run since 1112.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone Adelaide. Never port 8081. Answer every held request or Jest waits 15 s. Mocks must subscribe (useSyncExternalStore). Variables in jest.mock factories start with 'mock'. Render tests live in src/__tests__/render/. Grep src/__tests__ for a file name before rewording a screen. Read the branch from .git/HEAD; never run git.