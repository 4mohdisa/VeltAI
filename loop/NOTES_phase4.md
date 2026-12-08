# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)

NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL. BUILT only when every numbered item is done and tested. Branch loop/phase4 only. Never use action ask. One screen or component per prompt (max 5 numbered steps).

## Status
BUILT: 11 (owner check pending), 14a, 36, 39 (data only), 40, 41 (owner check pending), 42.
PARTIAL: 31 (soak).
Moved to body3d: 37, 38. Never touch src/components/body.
Row 31: rounds 1 to 280 done. Exit counter 3 of 10 (277, 278, 279 clean).
Last full checkpoint: round 279 (tsc 0; Jest 677 suites, 5,820 tests; lint 0; Go race 50 ok). Round 280 is a checkpoint too.

## Next
1. Round 280 (now): FULL CHECKPOINT (tsc, full app Jest, lint). No file changes. Counter moves to 4 if green.
2. Round 281: addUnread.property.test.ts uses helpers/unreadQueue.ts (remove its copy of the setup).
3. Maestro when allowed, then diff review. Any new bug resets the counter.
4. Full checkpoint again when the counter reaches 9.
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
Feedback: accept round 245 test edits; approve wording; confirm paywall and trial on server allowlist; HealthKit with no chip; feedback retention; one prompt a day as rolling 24 hours; Settings ratings ignore don't-ask; sign-out clears don't-ask list.
Goals: kJ stored as fractional kcal; macros re-split on raise; raised notice wording; Set my own off until a recommendation; reset toast with nothing to reset to.
Goals to Measurements: Back and Continue never return to Goals. Choose a Goals form or a return mode.
Analytics before purchase: server 402 drops onboarding and paywall funnel events. Confirm.
Nutrition Meals today follows Food day while totals are today (test.failing).
First-try kill gap (268): app killed during a workout's first send. Needs a design call.
Decision 9b: confirm setQueueAccount keeps only the signed-in account's writes.
Unread queue (271 to 273): amendQueued, discardQueued and rebaseQueued search memory only. Load the queue or report not applied. addUnread drops edits when a newer write shares its key; fix is a merge like body.
Quick add after a deep link, and gym session after a save from a deep link: go to the Gym or Food tab, or stay on the screen (277, 278). Kept as is, pinned by tests.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, settings.accountDetails.loadFailed, settings.appleHealthHint, Health purpose text, gymHistory.poweredByStrava, kJ range wording. Row 11 purpose strings en only. 14a es and fr feedback strings not required.
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; 0.453592 vs 0.45359237; three Gemini clients; saved dish edit from stale id (mutations.ts:897); queue storage key lume.offline.queue in 8 test files.
Candidates unconfirmed: Goals Recommended to Custom overwrites custom targets (goals.tsx:450); WeekEnergyCard i18n not reactive; launch waits on network up to 15 s.
Other: food pull to refresh blanks rows; profile edit while loading allows empty name; release builds show No plan yet (owner decision); WHOOP sessions have no label; gym history loads at most 200 sessions; offline sessions sit above newer server sessions until synced.
Goals: target under 1,500 for male; switch off while targets load or fail; blank protein floor can leave carbs at 0. Food: calories card shows 0 kcal when a day has only failed scans.
14a: open follow-up step ignores duringAction; FeatureRatingForm ignores false from saveFeedbackPromptState; chip save does not wait before duringAction changes.
Refused delete removes the row, which returns on refresh with no message. Long-press Delete meal is hard to find (design).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode; re-splits macros via deriveTargets (Isa to confirm). kJ target kept unrounded in band, stored as fractional kcal. resetGoalsToAi never zeros. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Manual entries win over Health samples. Health read off by default. iOS does not report read denials. HealthKit bridge @kingstinct/react-native-healthkit 16.2.0. Steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms. bodyProgressInputs mapping is my choice (to confirm). New strings en only, listed in ENGLISH_ONLY. Jev advisory only.
Feedback: per-feature don't-ask list in lume.feedbackDontAskAgain; sign-out clears it. npm run feedback writes FEEDBACK_SUMMARY.md (git ignored). Future times clamp to now. Thumbs up Send needs text; Skip sends no note. Server accepts only the 13 app feature keys. canRate keeps 30-day and 24-hour limits.
Round 275: history.tsx openDay uses closeOrFallback. Round 276: calendar.tsx uses closeOrFallback for four back calls. Round 277: quick-add.tsx unchanged (AUDIT M4). Round 278: gym/session.tsx unchanged; after a save with nothing behind it, the screen stays open on purpose (pinned by gymSessionSameDay and gymSessionTicksReset tests).
Round 280: Jev ranked the addUnread cleanup first (97%). Kept the checkpoint because the loop note marks this round as a required full gate run; cleanup moves to round 281.

## Gotchas
nvm use 22 (shell defaults to Node 24). Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Render tests are *.render.test.tsx in src/__tests__/render/. Add new hooks to src/lib/data/index.ts. Prompts must say: work only on loop/phase4, never switch, commit, push or merge. Simulator reads return 401 in local dev auth. Pass Jest lists via xargs in zsh. Never pgrep -fl. Property tests use pickFrom (src/__tests__/helpers/seededPick.ts), no fast-check. Shared generators: src/__tests__/helpers/foodStoreGen.ts; unread queue: src/__tests__/helpers/unreadQueue.ts. No Prettier on whole files. Two tests regex-match useDashboard source. Loop accepts at most 5 numbered steps and one screen per prompt.

## Not fixed
Carbs floored at 0. Strava and WHOOP imports do not count toward streak. Keyboard may cover feedback note box (not seen on simulator). DB allows any feature name 1 to 64 chars; only server checks the list. feature_rated in PRIVACY_DATA.md omits paywall and trial. Saved sessionCount negative or fractional accepted. A setting change saved during the launch read can lose to that read. A discarded write already on the wire still lands (by design). First-try kill gap in runOrQueueSequence. Queue storage key lume.offline.queue is written out by hand in 8 test files (not exported from queue.ts).

## Loop log
166 to 275: Rows 11, 41, Goals kJ, 14a (BUILT 251). Throttle, property tests, settings, checkpoints green (269: 670 suites, 5,807 tests). Bugs: 268 first-try kill gap; 272 and 273 unread queue (test.failing); 275 history.tsx back fallback (fixed); 276 calendar.tsx back fallbacks (fixed). 277 quick-add.tsx clean (counter 1). 278 gym/session.tsx clean, unchanged (counter 2). 279 full checkpoint clean: tsc 0, 677 suites, 5,820 tests, lint 0, Go race 50 ok (counter 3). 280 checkpoint (in progress).