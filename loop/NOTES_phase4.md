# Lume Loop Notes: Phase 4 (round 1112, RUNNING)
Goal: every row BUILT or EXACT and soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Prompt limit: 8 numbered steps, up to 3 screens per prompt. Every prompt names loop/phase4 first. One follow-up round per flagged task.
No ask: decide, record, carry on.

## Row 31 exit count
Clean checkpoint 1110: tsc 0, Jest 505/505 suites, 4585/4585 tests, 10/10 snapshots.
Round 1111 changed gym Finish (duration check, 6 tests). Full checkpoint pending in round 1112.
Clean streak: 0 (reset until 1112 checkpoint is green). Need 10 unbroken clean rounds.

## Status
All rows BUILT. None EXACT (Maestro not installed). Owner check pending: 20, 23, 26, 27, 32.
Row 31 PARTIAL. TestPG: 101 tests, none skipped.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro, set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.

## Loop queue
- Round 1112: full Jest and tsc checkpoint after gym Finish duration fix.
- account.tsx keyed by session (real path not keyed).
- Shared test animation mock lacks useReducedMotion (parked).
- CLOSED: gym Finish refuses bad required cardio Duration (en message, no request sent), gym exercise picker Retry, onboarding numbers, Goals numbers, create-path save, support address, workout cardio minutes, ParameterForm optional numbers.

## Blocked on Isa (do not retry)
- Whole-number fields accept decimals (duration, cadence, steps, split). Not breaking.
- Goals kJ range message says kcal (needs new en string).
- Shared whole-number helper in four places. Merge needs OK.
- Macro grams and fibre: no maximum. Refuse decimals silently: accept?
- Nutrition meal list day: today or picked day.
- mutations.ts:567: 400 or 403 edit shows nothing.
- Save to dishes on a logged row duplicates per tap.
- Typed numbers: reject, clamp or placeholder. Comma parsing (1,234 reads as 1.234).
- Grams pad whole numbers only (design change).
- Dropped writes after direct switch (queue.ts).
- Macro split (deriveTargets.ts, derive.go); goals.source.
- Expo SDK 57; Clerk peers; nested react-native-screens; npm findings.
- Server limits: recipe log, saved foods, saved meals. Fibre nullable.
- Shared helpers (need OK): useSendOnce, number parser, date helpers, account switch hook, list hook, relativeTime vs ago, queue keys, screen parsers, export hook, support address across app and web, wholeNumber.
- Product: custom targets, goal mode, units persistence, typed 0 macros, pasted -5, energy failed read, custom food kcal for kJ users.
- Copy (es and fr off limits): consent, win back, leaving, paywall terms, retention, legal, FAQ, withdrawal notice, gym duration message (es and fr fall back to English); placeholder you@example.com in signup.tsx.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; pins expo 56.0.24, expo-router 56.2.22; unsent food names in Keychain after sign out; same-day notifications after late permission; sign-out with unsaved gym ticks.
- Tooling and Apple: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro install.
- Row 23 flows: delete_account.yaml needs throwaway account; new_user_first_meal and paywall_storekit need accounts that never finished onboarding.

## Spotted, not fixed
SaveFood saves first, no error if server refuses. Scan card cannot explain over-limit. 403 on covered ai-consent shows Allow. Lint import rules. expo export. Duplicates: SavedMealsList and RecipesList; two useApi hooks; four units files. Notifications plan UTC when zone unreadable. Half-down rounding (1.15 kg shows 1.1). Unused key settings.accountDetails.savedOffline. Six notification tests under src/lib/notifications should move to src/__tests__. Secrets scan flags TOKEN literals. support.tsx fails Prettier. Number bar in whole-number mode turns 12.5 into 125. web/lib/site.ts keeps its own support address.

## Parked
Row 23 simulator runs (Maestro needed). Nested RN-screens dedupe. Energy card error flag. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Quiet hours carry-over on account switch. Source-text tests in phase14Regression.test.ts are brittle; line 154 redundant with 155 (deletion needs Isa OK). router.push must be cleared in measurements.render.test.tsx. productName.test.ts fails on any partial 'lumo' text. Animation test mock lacks useReducedMotion; Skeleton render tests use a stand-in.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female); Goals refuses below-floor, never raises. Goals calories above 10,000 refused. Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Keyed sessions use key={session}. Same-frame double taps use refs. Shared hooks need Isa's OK. Grams one decimal, calories whole. Goals and onboarding number fields whole numbers only. Support address in src/lib/config/support.ts. Blank height inches/feet count as 0; unreadable typed inches/feet store no draft. ParameterForm sends only plain decimals inside min and max. Gym exercise picker: loading and error with Retry, en only. Gym Finish blocks a missing, out of range or non-numeric required cardio Duration (en message, nothing sent); English-only list entry added to localeParity.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone Adelaide. Never port 8081. Sign-in is an email code. Answer every held request or Jest waits 15 s. React Compiler caches keyed bodies, so mocks must subscribe (useSyncExternalStore). Variables in jest.mock factories start with 'mock'. Linking.openURL is a jest.fn: mockClear before counting. Render tests live in src/__tests__/render/. Export uses Share.share. Never await a press while its request is held. Grep src/__tests__ for a file name before rewording a screen. Read the branch from .git/HEAD; never run git.