# Lume Loop Notes: Phase 4 (8 Dec 2026)

NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL. BUILT only when every numbered item is done and tested. Branch loop/phase4 only. Never use action ask. Never touch src/components/body.

## Status
BUILT: 11 (owner check pending), 14a, 36, 39 (data only), 40, 41 (owner check pending), 42.
PARTIAL: 31 (soak). Moved to body3d: 37, 38.
Row 31 exit counter: 0 of 10 (reset at round 291 and again at 292 after the gym session double-tap fix).
Last full checkpoint: round 280 (tsc 0; Jest 677 suites, 5,820 tests; lint 0). Go race 50 ok at 279.

## Next
1. Round 293: full checkpoint (tsc, full Jest, lint; no file changes).
2. Then: Privacy AI switch shows off while consent loads (src/app/profile/privacy.tsx). Fix if small, one screen.
3. One screen per round. Any new bug resets the counter.
4. Queue storage key export (src/lib round) only after the exit rule.
5. Row 39 item 2 after Isa picks a weigh-in source. Row 41: official Connect with Strava once Isa adds the file.
6. Stop only when the row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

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
Feedback: accept round 245 test edits; approve wording; confirm paywall and trial on server allowlist; HealthKit with no chip; feedback retention; one prompt a day as rolling 24 hours; Settings ratings ignore don't-ask; sign-out clears don't-ask list. Scan accuracy check ignores the Ask for feedback switch: intended? Should that switch also hide the scan accuracy check?
Goals: kJ stored as fractional kcal; macros re-split on raise; raised notice wording; Set my own off until a recommendation; reset toast with nothing to reset to.
Goals to Measurements: Back and Continue never return to Goals. Choose a Goals form or a return mode. Should Add your measurements on Goals keep opening onboarding?
Analytics before purchase: server 402 drops onboarding and paywall funnel events. Confirm.
Nutrition Meals today follows Food day while totals are today (test.failing). Should Meals today on Macros follow today or the Food tab day?
First-try kill gap (268): app killed during a workout's first send. Needs a design call.
Decision 9b: confirm setQueueAccount keeps only the signed-in account's writes (a different account signing in drops the other's queued writes).
Unread queue (271 to 273): amendQueued, discardQueued and rebaseQueued search memory only. addUnread drops edits when a newer write shares its key. Needs a fix choice.
Quick add and gym session after a save from a deep link: go to the tab or stay (277, 278). Kept as is, pinned by tests.
Meal history header back pill (labelled Food) falls back to Home, not Food tab (282). Choice for Isa.
feedback.tsx:82, leaving.tsx:120 and delete-account.tsx:101 call back directly (safe today; Cancel on delete account is the same class). Confirm they stay.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, settings.accountDetails.loadFailed, settings.appleHealthHint, Health purpose text, gymHistory.poweredByStrava, kJ range wording. Row 11 purpose strings en only. 14a es and fr feedback strings not required.
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; 0.453592 vs 0.45359237; three Gemini clients; saved dish edit from stale id (mutations.ts:897); queue storage key 'lume.offline.queue' typed out in 8 test files; isSessionExpired exported but unused outside queue.ts; many test files keep their own expo-router mock (share the global one).
Candidates unconfirmed: Goals Recommended to Custom overwrites custom targets (goals.tsx:450); WeekEnergyCard i18n not reactive; launch waits on network up to 15 s.
Other: food pull to refresh blanks rows; profile edit while loading allows empty name; release builds show No plan yet (owner decision); WHOOP sessions have no label; gym history loads at most 200 sessions; offline sessions sit above newer server sessions until synced.
Goals: target under 1,500 for male; switch off while targets load or fail; blank protein floor can leave carbs at 0. Food: calories card shows 0 kcal when a day has only failed scans.
14a: open follow-up step ignores duringAction; FeatureRatingForm ignores false from saveFeedbackPromptState; chip save does not wait before duringAction changes.
Refused delete removes the row, which returns on refresh with no message. Long-press Delete meal is hard to find (design).
Spotted, not fixed: Privacy AI switch shows off while consent is read (next round).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode; re-splits macros via deriveTargets (Isa to confirm). kJ target kept unrounded in band, stored as fractional kcal. resetGoalsToAi never zeros. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Manual entries win over Health samples. Health read off by default. iOS does not report read denials. HealthKit bridge @kingstinct/react-native-healthkit 16.2.0. Steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms. bodyProgressInputs mapping is my choice (to confirm). New strings en only, listed in ENGLISH_ONLY. Jev advisory only.
Feedback: per-feature don't-ask list in lume.feedbackDontAskAgain; sign-out clears it. npm run feedback writes FEEDBACK_SUMMARY.md (git ignored). Future times clamp to now. Thumbs up Send needs text; Skip sends no note. Server accepts only the 13 app feature keys. canRate keeps 30-day and 24-hour limits.
Rounds 275 to 277: history.tsx and calendar.tsx use closeOrFallback. quick-add.tsx unchanged. gym/session.tsx unchanged; screen stays open after a save with nothing behind it (pinned by tests).
Round 281: addUnread test uses shared helper unreadQueue.ts. Queue export held back: src/lib is read only during the soak.
Rounds 286 to 292: double pushes fixed with pushOnce at insights, energy, training, nutrition, gym/streak (both), profile/goals measurements, and gym/session exercise name (destination unchanged; 16 test mocks gained useFocusEffect).

## Gotchas
nvm use 22 (shell defaults to Node 24). Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Render tests are *.render.test.tsx in src/__tests__/render/. Add new hooks to src/lib/data/index.ts. Prompts must say: work only on loop/phase4, never switch, commit, push or merge. Simulator reads return 401 in local dev auth. Pass Jest lists via xargs in zsh. Never pgrep -fl. Property tests use pickFrom (src/__tests__/helpers/seededPick.ts), no fast-check. Shared generators: src/__tests__/helpers/foodStoreGen.ts; unread queue: src/__tests__/helpers/unreadQueue.ts. No Prettier on whole files. The Pick type from seededPick shadows TypeScript's Pick. Global expo-router mock is in render/setup.ts; spy on router.canGoBack per test. One screen per prompt.

## Not fixed
Carbs floored at 0. Strava and WHOOP imports do not count toward streak. Keyboard may cover feedback note box (not seen on simulator). DB allows any feature name 1 to 64 chars; only server checks the list. feature_rated in PRIVACY_DATA.md omits paywall and trial. Saved sessionCount negative or fractional accepted. A setting change saved during the launch read can lose to that read. A discarded write already on the wire still lands (by design). First-try kill gap in runOrQueueSequence. Queue storage key typed out in 8 test files. addUnread replaces the newer write's version with the older stored one when joining.

## Loop log
166 to 275: Rows 11, 41, Goals kJ, 14a (BUILT 251). Throttle, property tests, settings, checkpoints green. Bugs fixed: 275 history.tsx back fallback; 276 calendar.tsx back fallbacks. Pinned with test.failing: 268, 272, 273.
277 to 283: clean rounds, counter 1 to 7 (279 and 280 full checkpoints green).
284 to 291: double pushes fixed at account, insights, energy, training, nutrition, gym/streak, profile/goals. Counter reset each time.
292: double push at gym/session.tsx exercise name fixed with pushOnce and test. Counter reset to 0.