# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)

NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL. BUILT only when every numbered item is done and tested. Branch loop/phase4 only. Never use action ask.

## Status
BUILT: 11 (owner check pending), 14a, 36, 39 (data only), 40, 41 (owner check pending), 42.
PARTIAL: 31 (soak). Moved to body3d: 37, 38. Never touch src/components/body.
Row 31 soak: rounds 1 to 269 done. Exit counter: 0 of 10 (reset in 269 by the first-try kill gap, see Not fixed).
Last full checkpoint: round 269 (tsc 0; Jest 670 suites, 5,807 tests pass). Lint and Go race not run this checkpoint.

## Next
1. Round 270: property tests on account changes during sequenced replay (queue.ts setQueueAccount, closeQueueSession, runUnit account check).
2. Soak rounds, one method each (read code, property tests, Maestro when allowed, diff review). Any new bug resets the counter to 0.
3. Full checkpoint (tsc, full app Jest, lint, Go race) when the counter reaches 9 clean rounds.
4. Row 39 item 2 only after Isa picks a weigh-in source. Row 41: wire official Connect with Strava once Isa adds the file.
5. Stop only when the row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11 (HealthKit on app ID, prebuild, new dev build, grant and deny). ios/ is stale: npx expo prebuild --clean.
14a device: both chip steps, including keyboard over the note box.
Gemini live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro. Set E2E_EMAIL and a dev Clerk key.
Hosted migrations and web deploy to lume.fit.
Row 41: Strava zip into assets/brand/strava; WHOOP terms and logo; Apple artwork licence.
Row 39: Isa picks weigh-in source; confirm bodyProgressInputs mapping.
Goals and Food: confirm decisions; confirm 'Add custom food' logs to the chosen meal then clears it.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.
Streak for imports: should Strava or WHOOP imports count?
Feedback: accept round 245 test edits; approve 'What do you like?' and thumbs down wording; confirm paywall and trial on server allowlist; HealthKit with no chip; feedback retention; 'one prompt a day' as rolling 24 hours; Settings ratings ignore 'don't ask again'; sign-out clears don't-ask list and resets switch.
Goals: kJ stored as fractional kcal; macros re-split on raise; raised notice wording; Set my own off until a recommendation; reset toast with nothing to reset to.
Goals to Measurements: Goals opens onboarding Measurements, whose Back and Continue never return to Goals. Choose a Goals-own form or a return mode.
Analytics before purchase: server 402 drops onboarding and paywall funnel events (decision 26 Nov). Confirm.
Nutrition 'Meals today' follows the Food day while totals are today (nutritionMealsToday test.failing).
First-try kill gap (round 268): if the app is killed during a workout's first send, the server session exists but its remaining exercises and the complete step are never sent. Fix needs a design call: queueing before sending risks a double send during a concurrent flush.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, settings.accountDetails.loadFailed, settings.appleHealthHint, Health purpose text, gymHistory.poweredByStrava, kJ range wording. Row 11 purpose strings en only. 14a: es and fr feedback strings not required.
Duplicates: wholeNumber; new-day effect across five tabs; account-change reset in src/lib/data; RecipesList and SavedMealsList; openSubscriptions and restore in three profile screens; save guard in quick-add, label-scan, new-recipe; amount in week and energy; closeOrFallback in LegalRedirect; dayReadout vs weekdayShort; 0.453592 vs 0.45359237 pound factor; three Gemini HTTP clients; ApiError 404 check; saveFoodPreferences vs storeInSession; hhmm vs formatTime; per 100 g maths; local SLOTS and round1 in label-scan.tsx; withoutItem recomputes every meal.
Candidates unconfirmed: Goals Recommended to Custom overwrites custom targets (goals.tsx:450); WeekEnergyCard i18n not reactive; history router.back without fallback (food/history.tsx:100); saved dish edit from changed id dropped (mutations.ts:897); launch waits on network up to 15 s.
Subscription reads server twice. Food pull to refresh blanks rows. Muscle focus header dash while loading. Logging weight does not change profile weight (by design). Health provider does not persist status across relaunch. Profile edit while loading allows empty name. Release builds show No plan yet (owner decision). WHOOP sessions have no label. Gym history loads at most 200 sessions. Offline sessions sit above newer server sessions until synced.
Goals: target under 1,500 for male; switch off while targets load or fail; blank protein floor can leave carbs at 0. Food: calories card shows 0 kcal when a day has only failed scans.
14a: open follow-up step ignores duringAction; FeatureRatingForm ignores false from saveFeedbackPromptState; chip save does not wait before duringAction changes. Duplicate feature kept in Settings (harmless).
Round 263: a server refusal of a delete removes the row now and it returns on next refresh with no message. Long-press Delete meal is hard to find (design decision).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode; re-splits macros via deriveTargets (Isa to confirm). kJ target kept unrounded in band, stored as fractional kcal. resetGoalsToAi falls back to server row, then derived targets, then current custom targets; never zeros. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Manual entries win over Health samples. Health read off by default behind appleHealthEnabled. setAppleHealth(true) throws and leaves setting off on failure. iOS does not report read denials. Native bridge @kingstinct/react-native-healthkit 16.2.0. Steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms. bodyProgressInputs mapping is my choice (needs confirming). New strings en only, listed in ENGLISH_ONLY. Jev advisory only; Jev 'ask' never used.
Feedback: per-feature don't-ask list in lume.feedbackDontAskAgain; sign-out clears it. npm run feedback writes FEEDBACK_SUMMARY.md (git ignored). Future feedback times clamp to now. Thumbs up Send needs text; Skip sends no note. Server accepts only the 13 app feature keys. Deletion and export cover feedback rows and notes. canRate keeps both the 30-day and 24-hour limits.
Round 264: useDashboard hydrates today's food log, not the Food tab's day. Round 265: Restore disabled while purchase or restore in flight. Round 266: Continue disabled while restoring.
Round 267: property tests on offline queue replay and discard paths. Round 268: property tests on sequenced gym writes resuming after restart (found the first-try kill gap). Round 270 method: account changes during sequenced replay.

## Gotchas
nvm use 22 (default shell Node 24). Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Render tests are *.render.test.tsx in src/__tests__/render/. Feedback host test: src/__tests__/featureFeedbackHost.render.test.tsx. Add new hooks to src/lib/data/index.ts. Every prompt must say: work only on loop/phase4, never switch, commit, push or merge. Simulator server reads return 401 in local dev auth mode. In zsh, pass file lists to Jest through xargs. Never use pgrep -fl. Property tests use pickFrom (src/__tests__/helpers/seededPick.ts), no fast-check. Shared generators: src/__tests__/helpers/foodStoreGen.ts. Do not run Prettier on whole files. Two tests regex-match useDashboard source text (summaryNoFabrication, hydrationErrorScreens). Loop rejects prompts with more than 5 steps.

## Not fixed
Carbs floored at 0. Strava and WHOOP imports do not count toward the streak. Day with only failed scans shows 0 kcal. Keyboard may cover either feedback step's note box (not seen on simulator). Database allows any feature name of 1 to 64 characters; only the server check enforces the list. feature_rated in PRIVACY_DATA.md does not list paywall and trial. Saved feature time 1e400 reads as Infinity (clamped on current save paths). Saved sessionCount negative or fractional is accepted. A setting change saved during the launch read can lose to that read. A discarded write already on the wire still lands (by design, ponytail note on discardQueued). A refused delete comes back with no message on next refresh. First-try kill gap in runOrQueueSequence (see Blocked).

## Loop log
166 to 251: Rows 11, 41, Goals kJ, 14a feedback (BUILT at 251). 252 to 262: throttle, property, settings and checkpoint work; 262 green. 263: food log move and delete read, clean. 264: useDashboard fixed, counter reset. 265: paywall Restore during purchase; fixed. 266: paywall Continue during restore; fixed. 267: offline queue property tests, clean (counter 1). 268: sequenced gym resume property tests, clean on the test side, found the first-try kill gap (counter 0 by the new-bug rule). 269: checkpoint green (670 suites, 5,807 tests, tsc 0).