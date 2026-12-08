# Lume Loop Notes: Phase 4 (9 Dec 2026, after round 296)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never touch src/components/body. Never stop while any row is DIFFERENT or PARTIAL.

## Status
BUILT: 11 (owner check pending), 14a, 36, 39 (data only), 40, 41 (owner check pending), 42.
PARTIAL: 31 (soak). Moved to body3d: 37, 38.
Row 31 exit counter: 1 of 10 (round 296 full checkpoint green: tsc 0; Jest 686 suites, 5,834 tests; lint 0).

## Next
1. Round 297: Food tab add and edit flows read review (Quick add, meal detail sheet, saved meals). Green or a fixed bug is handled per the soak rule; a new bug resets the counter.
2. Then one soak screen per round. Any new bug resets the counter.
3. Queue storage key export after the exit rule (needs a src/lib round).
4. Row 39 item 2 after Isa picks a weigh-in source. Row 41: official Strava Connect once Isa adds the file.
5. Stop only when the row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11 (HealthKit: app ID, prebuild, new dev build, grant and deny). ios/ is stale: npx expo prebuild --clean.
14a device: both chip steps, including keyboard over the note box.
Gemini live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro. Set E2E_EMAIL and a dev Clerk key.
Hosted migrations and web deploy to lume.fit.
Row 41: Strava zip into assets/brand/strava; WHOOP terms and logo; Apple artwork licence.
Row 39: Isa picks weigh-in source; confirm bodyProgressInputs mapping.
Goals and Food: confirm decisions; confirm Add custom food logs to the chosen meal then clears it.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.
Streak for imports: should Strava or WHOOP imports count?
Feedback: accept round 245 test edits; approve wording; paywall and trial on server allowlist; HealthKit with no chip; feedback retention; one prompt a day as rolling 24 hours; Settings ratings ignore don't-ask; sign-out clears don't-ask list; scan accuracy check ignores the Ask for feedback switch (intended?).
Goals: kJ stored as fractional kcal; macros re-split on raise; raised notice wording; Set my own off until a recommendation; reset toast with nothing to reset to.
Goals to Measurements: Back and Continue never return to Goals; choose a return mode; should Add your measurements keep opening onboarding?
Analytics before purchase: server 402 drops onboarding and paywall funnel events. Confirm.
Meals today on Macros: follow today or the Food tab day? (test.failing)
First-try kill gap (268): app killed during a workout's first send. Needs a design call.
Decision 9b: confirm setQueueAccount keeps only the signed-in account's writes.
Unread queue (271 to 273): amendQueued, discardQueued and rebaseQueued search memory only; addUnread drops edits when a newer write shares its key. Needs a fix choice.
Quick add and gym session after a deep link save: go to tab or stay (277, 278). Kept as is, pinned.
Meal history back pill falls back to Home, not Food (282). Choice for Isa.
feedback.tsx:82, leaving.tsx:120, delete-account.tsx:101 call back directly. Confirm they stay.
Privacy AI switch on failed consent read: keep on (withdraw reachable) or disable until Retry works (294). Current: on.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, settings.accountDetails.loadFailed, settings.appleHealthHint, Health purpose text, gymHistory.poweredByStrava, kJ range wording. Row 11 purpose strings en only. 14a es and fr feedback strings not required.
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; 0.453592 vs 0.45359237; three Gemini clients; saved dish edit from stale id (mutations.ts:897); queue key 'lume.offline.queue' typed out in 8 test files; isSessionExpired exported but unused; test files keep their own expo-router mock; privacy.tsx double blank line before return.
Candidates unconfirmed: Goals Recommended to Custom overwrites custom targets (goals.tsx:450); WeekEnergyCard i18n not reactive; launch waits on network up to 15 s.
Other: food pull to refresh blanks rows; profile edit while loading allows empty name; release builds show No plan yet (owner decision); WHOOP sessions have no label; gym history loads at most 200 sessions; offline sessions sit above newer server sessions until synced.
Goals: target under 1,500 for male; switch off while targets load or fail; blank protein floor can leave carbs at 0. Food: calories card shows 0 kcal when a day has only failed scans.
14a: open follow-up step ignores duringAction; FeatureRatingForm ignores false from saveFeedbackPromptState; chip save does not wait before duringAction changes.
Refused delete removes the row, which returns on refresh with no message. Long-press Delete meal is hard to find (design).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode; re-splits macros via deriveTargets (Isa to confirm). kJ target kept unrounded, stored as fractional kcal. resetGoalsToAi never zeros. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Manual entries win over Health samples. Health read off by default. iOS does not report read denials. HealthKit bridge @kingstinct/react-native-healthkit 16.2.0. Steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms. bodyProgressInputs mapping is my choice (to confirm). New strings en only, listed in ENGLISH_ONLY. Jev advisory only.
Feedback: per-feature don't-ask list in lume.feedbackDontAskAgain; sign-out clears it. npm run feedback writes FEEDBACK_SUMMARY.md (git ignored). Future times clamp to now. Thumbs up Send needs text; Skip sends no note. Server accepts only the 13 app feature keys. canRate keeps 30-day and 24-hour limits.
Rounds 275 to 277: history.tsx and calendar.tsx use closeOrFallback. quick-add.tsx and gym/session.tsx keep canGoBack branches; screen stays open after a save with nothing behind it (pinned).
Rounds 286 to 292 and 294 to 296: double pushes fixed with pushOnce (src/lib/nav.ts). Privacy AI row disabled with Checking while loading; failed read shows Retry.

## Gotchas
nvm use 22 (shell defaults to Node 24). Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Render tests are *.render.test.tsx in src/__tests__/render/. Add new hooks to src/lib/data/index.ts. Prompts must say: work only on loop/phase4, never switch, commit, push or merge. Simulator reads return 401 in local dev auth. Pass Jest lists via xargs in zsh. Never pgrep -fl. Property tests use pickFrom (src/__tests__/helpers/seededPick.ts), no fast-check. Shared generators: src/__tests__/helpers/foodStoreGen.ts; unread queue: src/__tests__/helpers/unreadQueue.ts. No Prettier on whole files. The Pick type from seededPick shadows TypeScript's Pick. Global expo-router mock is in render/setup.ts; spy on router.canGoBack per test. Many tests mock expo-router locally: a new hook must be added to each copy. One screen per prompt. BSD sed has no \b; use perl. jest.mock factories may only reference mock-prefixed variables.

## Not fixed
Carbs floored at 0. Strava and WHOOP imports do not count toward streak. Keyboard may cover feedback note box (not seen on simulator). DB allows any feature name 1 to 64 chars; only server checks the list. feature_rated in PRIVACY_DATA.md omits paywall and trial. Saved sessionCount negative or fractional accepted. A setting change saved during the launch read can lose to that read. A discarded write already on the wire still lands (by design). First-try kill gap in runOrQueueSequence. addUnread replaces the newer write's version with the older stored one when joining. isSessionExpired exported but unused.

## Loop log
166 to 292: Rows 11, 41, 14a, Goals kJ, throttle, property tests, settings and checkpoints green. Bugs fixed: 275, 276 back fallbacks; 284 to 292 double pushes. Pinned with test.failing: 268, 272, 273.
293: full checkpoint green, counter 1.
294: Privacy AI row disabled with Checking while loading; failed read shows Retry; counter reset to 0.
295: privacy render tests green, no change.
296: full checkpoint green (tsc 0; Jest 686 suites, 5,834 tests; lint 0). Counter 1.
297: Food add and edit flows read review (in progress).