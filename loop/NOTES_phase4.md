# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)

NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL. BUILT only when every numbered item is done and tested. Branch loop/phase4 only. Never use action ask.

## Status
BUILT: 11 (owner check pending), 14a, 36, 39 (data only), 40, 41 (owner check pending), 42.
PARTIAL: 31 (soak).
Moved to body3d: 37, 38. Never touch src/components/body.
Row 31 soak: rounds 1 to 261 done. Exit counter: 2 of 10 clean rounds (260, 261).
Last full checkpoint: round 258 (tsc 0; Jest 667 suites, 5,788 tests; Go race ok; lint 0).

## Next
1. Round 262: checkpoint (tsc, Jest, Go race, lint). Checkpoints do not count as clean rounds. Round 257 line now in Row 31 notes.
2. Then soak rounds 263 onward, one method per round (read code, property tests, Maestro when allowed, diff review). Any new bug resets the counter to 0.
3. Row 39 item 2 only after Isa picks a weigh-in source. Row 41: wire official Connect with Strava once Isa adds the file.
4. Stop only when the row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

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
Feedback: accept round 245 test edits; approve 'What do you like?' and thumbs down reason wording; confirm paywall and trial on server allowlist; HealthKit with no chip; feedback retention; 'one prompt a day' as rolling 24 hours; helper and group heading wording; Settings ratings share the chip's 24 hour limit and ignore 'don't ask again'; sign-out clears the don't ask list and resets the switch to on.
Goals: kJ stored as fractional kcal; macros re-split on raise; raised notice wording; Set my own off until a recommendation; reset toast with nothing to reset to.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, settings.accountDetails.loadFailed, settings.appleHealthHint, Health purpose text, gymHistory.poweredByStrava, kJ range wording. Row 11 purpose strings en only. 14a: es and fr feedback strings not required.
Duplicates: ApiError 404 check; ai_daily_limit_reached check; saveFoodPreferences vs storeInSession; hhmm vs formatTime; activity level check; per 100 g maths; local SLOTS and round1 in label-scan.tsx; withoutItem recomputes every meal (correct, extra work); move back to an emptied meal gets a new id at end of day.
Subscription reads server twice. Food pull to refresh blanks rows. Duplicated followToday and selectedFoodDate. Prettier not a gate. Muscle focus header dash while loading. Logging weight does not change profile weight (by design). Health provider does not persist requested status across relaunch. Profile edit while loading allows empty name. Release builds show No plan yet (owner decision). WHOOP sessions have no label. Gym history loads at most 200 sessions. Offline sessions sit above newer server sessions until synced. Goals: target under 1,500 for male; switch off while targets load or fail; blank protein floor can leave carbs at 0. Food: calories card shows 0 kcal when a day has only failed scans. 14a: open follow-up step ignores every duringAction signal; FeatureRatingForm ignores a false from saveFeedbackPromptState; chip save does not wait before duringAction changes. Test act() and API unreachable warnings are harmless. Oct DST 30 day wait is harmless.
Feedback settings: duplicate feature kept (harmless). A failed write after a successful read stays pending until next change or launch (same as notifications).
Food: recompute does not total fibre while hooks.ts weekly totals do; likely intentional (meal cards show four macros), confirm.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode; re-splits macros via deriveTargets (Isa to confirm). kJ target kept unrounded in band, stored as fractional kcal. resetGoalsToAi falls back to server row, then derived targets, then current custom targets; never zeros. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Manual entries win over Health samples. Health read off by default behind appleHealthEnabled. setAppleHealth(true) throws and leaves setting off on failure. iOS does not report read denials. Native bridge @kingstinct/react-native-healthkit 16.2.0. Steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms. bodyProgressInputs mapping is my choice (needs confirming). New strings en only, listed in ENGLISH_ONLY. Jev advisory only; Jev 'ask' is never used.
Feedback: per feature don't-ask list in lume.feedbackDontAskAgain; Settings ratings ignore that list. Both settings in the settings store (own secure-store keys); sign-out clears them. Round 257: unread flag and pending changes merged with saved list after a failed launch read. Sign-out cancels a running read. npm run feedback writes FEEDBACK_SUMMARY.md (git ignored). Future feedback times clamp to now. Thumbs up Send needs text; Skip sends no note. Server accepts only the 13 app feature keys. Deletion and export cover feedback rows and notes. HealthKit chip kept as owner check.
Round 261 prompt rewritten to 5 steps after the loop rejected an 8 step prompt (max 5). Round 262 is a checkpoint, not a clean round.

## Gotchas
nvm use 22 (default shell Node 24). Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Render tests are *.render.test.tsx in src/__tests__/render/. Feedback host test: src/__tests__/featureFeedbackHost.render.test.tsx. Add new hooks to src/lib/data/index.ts. Every prompt must say: work only on loop/phase4, never switch, commit, push or merge. Simulator server reads return 401 in local dev auth mode. In zsh, pass file lists to Jest through xargs. Never use pgrep -fl. No new dependencies for property tests (use pickFrom). Shared property generators live in src/__tests__/helpers/foodStoreGen.ts.

## Loop log
166 to 201: Rows 11, 41 and Goals kJ range. 205 to 251: checkpoints and 14a feedback (14a BUILT at 251). 252 to 257: throttle, property and settings store fixes (255 and 256 not clean; 257 merge fixed). 258: checkpoint passed. 259: 257 follow-up closed, no fixes. 260: foodStore property tests, clean. 261: move, resolve and delete property tests, clean. 262: checkpoint (prompted, 5 steps).

## Not fixed
Carbs floored at 0, so very high body weight can miss a raised macro target. Strava and WHOOP imports do not count toward the streak. Day with only failed scans shows 0 kcal. Keyboard may cover either feedback step's note box (not seen on simulator). Database allows any feature name of 1 to 64 characters; only the server check enforces the list. feature_rated in PRIVACY_DATA.md does not list paywall and trial. Saved feature time 1e400 reads as Infinity (clamped on current save paths). Saved sessionCount negative or fractional is accepted (only delays the first prompt). A setting change saved during the launch read can lose to that read, so the next launch may load the older value.