# Lume Loop Notes: Phase 4 (round 1039, RUNNING)
Goal: every row BUILT or EXACT and the soak row exit rule met. Branch loop/phase4 only. Never push, merge or switch. Owner steps: OWNER_CHECKS_phase4.md.

## Row 31 exit count
Round 1038: real bug fixed in gym/session.tsx (account switch kept A's ticks, Finish could save A's workout to B). Count reset to 0.
Rounds 1039 to 1048 must find no new bug with every gate green.

## Status
All rows BUILT. No row EXACT (Maestro not installed). Owner check pending: 20, 23, 26, 27, 32.
Last full gates (1031): tsc 0 errors, lint 0, Jest 480 suites and 4,419 tests, Go race 49 ok, TestPG 2,036 run and 0 skipped, secrets scan clean, manifest OK.
Since then: custom food, detail double tap (fixed, pinned), reviews 1034 to 1037, gym session account switch (1038, fixed, pinned, 2 tests).

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan and rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro and set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.

## Blocked on Isa (do not retry)
- Nutrition meal list day: (a) today: nutrition.tsx:73 to useFoodLog(today), flip test.failing in nutritionMealsToday, update past-day case in nutritionMidnight; (b) picked day: ring and labels follow that day.
- mutations.ts:567: non retryable refusal (400, 403) in sendHeldEdits shows no message and does not reload. Fix: same as 409 branch (lines 552 to 553). Shared helper, needs OK.
- Save to dishes on a logged row leaves the sheet open (one time action or Saved state?).
- Typed numbers: reject, clamp or placeholder before src/lib/units.ts (Unicode digits give NaN, huge values Infinity).
- Dropped writes after a direct account switch (queue.ts mayQueue, keepWrite): keep for A or keep the drop?
- Macro split (deriveTargets.ts and derive.go), goals.source (mutations.ts).
- Release: apply 20261201000002 to hosted Supabase.
- Launch: Expo SDK 57; Clerk peers and pin; nested react-native-screens; npm findings.
- Server limits: recipe log, saved foods, saved meals. Fibre nullable.
- Shared helpers (need OK): useSendOnce, number parser, date helpers, account switch hook, list hook, relativeTime vs ago, queue keys, screen parsers.
- Product: custom targets, goal mode, units persistence, typed 0 macros, pasted -5, 1,234 reads as 1.234, energy failed read looks empty, custom food kcal always even for kJ users, detail.tsx rounds grams and kcal when saving a logged row.
- Copy (es and fr off limits): consent, win back, leaving, paywall terms, retention, legal, FAQ, withdrawal notice.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; pins expo 56.0.24, expo-router 56.2.22; unsent food names in Keychain after sign out; same-day notifications after late permission grant; sign-out with unsaved gym ticks (alert or silent drop).
- Tooling and Apple: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro install.
- Row 23 flows: delete_account.yaml needs a throwaway account; new_user_first_meal and paywall_storekit need accounts that never finished onboarding.
- Placeholder you@example.com in signup.tsx is untranslated (copy change for Isa).

## Spotted, not fixed
SaveFood saves first, no error if server refuses (shared helper). Scan card cannot explain over-limit. Toast after leaving My Meals. 403 on covered ai-consent shows Allow. Export and support mailto double tap. Support email hard-coded in support.tsx. Lint import rules. expo export. Duplicates: SavedMealsList and RecipesList session wrapper; two useApi hooks (gymSchedule, energy); four units property files overlap. Notifications plan UTC when zone unreadable. Half-down rounding (1.15 kg shows 1.1). Unused key settings.accountDetails.savedOffline. Six notification tests under src/lib/notifications should move to src/__tests__. swapSavedId copies whole savedFoods list. Secrets scan flags 16+ char TOKEN literals. Strava and WHOOP errors give no reason. Dev only: after reset, dev seed meals (1,300 kcal) show until first read lands. Gym exercise picker loading and error states not read. Queue flush for a gym session coming back online not traced.

## Parked
Row 23 simulator runs (Maestro needed). Nested RN-screens dedupe. Energy card error flag. Scan pipeline hunt (trackScanStart). GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. Saved food and streak freezes bypass the queue. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Quiet hours carry-over on account switch. account.tsx keys guard by session number. row27_soak header says E2E_PASSWORD unused (it is the email code).

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Keyed sessions use key={session}. Same-frame double taps use refs. Shared hooks need Isa's OK. Jev's signals are advisory. Run chosen over asking: the brief forbids ask.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone Adelaide. Never port 8081. Sign-in is an email code, not a password. Late-answer guards are layered: removing one rarely fails a test. Answer every held request or Jest waits 15 s.