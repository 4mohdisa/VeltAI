# Lume Loop Notes: Phase 4 (round 337, 9 Dec 2026)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never touch src/components/body. Never stop while any row is DIFFERENT or PARTIAL. Prompts: max 5 numbered steps, no git commands, say built and tested (never verified). Every prompt states the loop/phase4 branch rule.

## Status
BUILT: 11 (owner check pending), 14a, 36, 39 (data only), 40, 41 (owner check pending), 42.
PARTIAL: 31 (soak). Moved to body3d: 37, 38.
Row 31 exit counter: 0 of 10. Test-only fixes do not reset it. Any new app bug does.

## Next
1. Round 337: profile/index.tsx:136 gym skeleton keeps held stats during a re-read, with render test profileKeepsGymStats and an old-code failure proof. In progress.
2. Held-row sweep, one screen per round: gym/log-session.tsx:174, dashboard/nutrition.tsx:160 (chart).
3. Gym tab streak rule (gym.tsx:63) treats the dev seed as held. Check and fix in the sweep.
4. Full checkpoint after the sweep (tsc, Jest, Go).
5. Any new app bug resets the counter.
6. Queue storage key export after the exit rule.
7. Row 39 item 2 after Isa picks a weigh-in source. Row 41: official Strava Connect once Isa adds the file.
8. Stop only when the Row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11 (HealthKit app ID, prebuild, new dev build). ios/ is stale: npx expo prebuild --clean.
14a device: chip steps, including keyboard over the note box.
WeekStrip two-month label may wrap on a narrow phone.
Gemini live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro. Set E2E_EMAIL and dev Clerk key. Hosted migrations and web deploy to lume.fit.
Row 41: Strava zip into assets/brand/strava; WHOOP terms and logo; Apple artwork licence.
Row 39: Isa picks weigh-in source; confirm bodyProgressInputs mapping.
Goals and Food: confirm decisions.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Clerk, SDK 57, npm audit, nested screens. Streak for imports.
Ask Lume 402 false no-answer (aiBrain.ts:220-223). aiBrain 403 consent push uses plain navigate (aiBrain.ts:231). Label scan 402 router.back (label-scan.tsx:150). App-wide double back. saveScannedItem row-ready check (scan.ts:495). Privacy AI switch on failed read (294). Saved meals servings choice. Unread queue 271-273. Deep links 277, 278. Meal history back pill (282). Privacy Back with nothing behind goes home, not Profile.
Feedback and Goals decisions: see OWNER_CHECKS_phase4.md.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose text, poweredByStrava, kJ range wording. Row 11 purpose strings en only. 14a es and fr feedback strings not required.
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; three Gemini clients; saved dish edit from stale id (mutations.ts:897, detail.tsx:338); queue key typed out in 8 test files; isSessionExpired unused; expo-router mocks per file.
Candidates: Goals Recommended to Custom overwrites custom targets; WeekEnergyCard i18n not reactive; launch waits 15 s on network; food pull to refresh blanks rows; WHOOP sessions have no label; gym history loads at most 200 sessions.
Other: Refused delete removes the row with no message. Long-press Delete meal is hard to find. New recipe Retry keeps the error for the 250 ms debounce. Calendar failed read drops subtitle (design). Insights has no skeleton during consent check (design).
Midnight: Today tab macro rows show the new day's store during the re-read (fix in 335 covers held rows; midnight new-day store still open).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode; macros re-split via deriveTargets (Isa to confirm). kJ kept as fractional kcal. resetGoalsToAi never zeros. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Manual entries win over Health samples. Health read off by default; steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms. Feedback: per-feature don't-ask in lume.feedbackDontAskAgain; sign-out clears it; server accepts only the 13 app feature keys. One-tap + logs 100 g per tap, by design. Use closeOrFallback for any close or back on a screen that can open with nothing behind it. Use pushOnce for router.push. Fix on the screen only; shared helpers stay unchanged. Held rows stay visible during a retry: skeleton only when loading and nothing held. Today tab 'held' means a read has landed on this screen (gymRead, foodRead flags). Jev advisory only.

## Gotchas
nvm use 22; TZ Australia/Adelaide; Jest --ci; pass file lists through xargs. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Render tests: src/__tests__/render/*.render.test.tsx. Add new hooks to src/lib/data/index.ts. Many tests mock expo-router locally: a new hook must go in each copy. BSD sed has no \b; use perl. allText fails on history.tsx; use findAll. Network failures retried with real delays: use a 400 in tests. No git commands at all. Food tab is src/app/(tabs)/food.tsx. To prove a test fails on old code, swap the old condition back temporarily, then restore.

## Not fixed
Carbs floored at 0. Keyboard may cover feedback note box. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer version with older when joining. Week strip two-month label wrap unverified. history.tsx day labels go stale past midnight.

## Loop log
166 to 309: Rows 11, 41, 14a, Goals kJ, throttle, property tests, settings, double push fixes, Food, Calendar, Meal history, week strip, label and photo scanner Close fixes.
310 to 327: soak with fixes; full checkpoint clean at 325 (698 suites, 5,855 tests, 0 type errors).
328 to 329: meals.tsx and privacy.tsx clean.
330: checkpoint clean (tsc 0 errors; Jest 699 suites, 5,857 tests).
331: gym/history.tsx keeps held sessions during a re-read. Counter reset to 0 of 10.
332 to 334: Food tab held-meals fix built and tested. Counter stays 0 of 10.
335: Today tab macro rows and streak keep held rows during a re-read (flags gymRead, foodRead; render test todayKeepsRows). Counter stays 0 of 10.
336: Today tab gym card uses streakPending (index.tsx ~216), with keep-rows test failing on old code. Built and tested. Counter stays 0 of 10.
337: in progress, profile/index.tsx:136 gym skeleton.