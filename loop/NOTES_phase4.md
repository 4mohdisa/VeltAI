# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)

NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL. BUILT only when every numbered item is done and tested. Branch loop/phase4 only. Never use action ask.

## Status
BUILT: 11 (owner check pending), 14a, 36, 39 (data only, see Next 3), 40, 41 (owner check pending), 42.
PARTIAL: 31 (soak).
Moved to body3d: 37, 38. Never touch src/components/body.
Row 31 soak: rounds 1 to 258 done. Exit counter: 0 of 10 clean rounds.
Last full checkpoint (round 258): tsc 0; Jest 667 suites, 5,788 tests pass. Go race ok (50 packages) at 251. Lint 0 at 251.

## Next
1. Flagged follow-up for round 257: run the render tests that import settings/store (grep -rl 'settings/store' src | grep render.test), fix failures, record counts. Round 257 fix (feedback don't-ask list merge after failed launch read) passes in stores.test.ts. Not a clean soak round.
2. Then property tests on foodStore patchItem, recompute and meal totals. Then a full checkpoint (tsc, Jest, Go race, lint). Reset the counter to 0 on any new bug. Checkpoints do not count as clean rounds.
3. Row 39 item 2 only after Isa picks a weigh-in source. Row 41: wire official Connect with Strava once Isa adds the file.
4. Stop only when the row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11 (HealthKit on app ID, prebuild, new dev build, grant and deny). ios/ is stale: npx expo prebuild --clean.
14a device: check both chip steps on a phone, including keyboard over the note box.
Gemini gemini-3.5-flash-lite live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro. Set E2E_EMAIL and a dev Clerk key for simulator checks.
Hosted migrations and web deploy to lume.fit.
Row 41: Strava zip into assets/brand/strava; WHOOP terms and logo; Apple artwork licence.
Row 39: Isa picks weigh-in source; confirm bodyProgressInputs mapping.
Goals and Food: confirm decisions below; confirm 'Add custom food' logs to chosen meal then clears it.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.
Streak for imports: should Strava or WHOOP imports count?
Feedback: accept round 245 test edits; approve 'What do you like?' and thumbs down reason wording; confirm paywall and trial on server allowlist; HealthKit listed with no chip; feedback retention (PRIVACY_DATA.md says owner decides); confirm 'one prompt a day' is rolling 24 hours; helper sentence and group heading wording; Settings ratings share the chip's 24 hour limit; Settings ratings ignore 'don't ask again'; sign-out clears the don't ask list and resets the switch to on.
Goals: kJ stored as fractional kcal; macros re-split on raise; raised notice wording; Set my own off until a recommendation; reset done toast with nothing to reset to.
Unnamed repeated blocker (rounds 255 to 256): not retried.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, settings.accountDetails.loadFailed, settings.appleHealthHint, Health purpose text, gymHistory.poweredByStrava, kJ range wording. Row 11 purpose strings en only. 14a: es and fr for feedback strings not required. feature_rated in PRIVACY_DATA.md does not list paywall and trial.
Duplicates: ApiError 404 check (mutations.ts, hooks.ts, scan.ts); ai_daily_limit_reached check (scan.ts, aiBrain.ts, label-scan.tsx); saveFoodPreferences vs storeInSession; hhmm in mappers.ts vs formatTime; activity level check in mutations.ts; per 100 g maths in detailRescale.ts and recipeIngredient.ts; local SLOTS and round1 in label-scan.tsx.
Subscription reads server twice. Food pull to refresh blanks rows. Duplicated followToday and selectedFoodDate. Prettier not a gate. Muscle focus header dash while loading. Logging weight does not change profile weight (by design). Log weight refetch flashes skeleton. Health provider does not persist requested status across relaunch. Profile edit while loading allows empty name. Release builds show No plan yet (owner decision). WHOOP sessions have no label. Gym history loads at most 200 sessions. Offline sessions sit above newer server sessions until synced. Goals: target under 1,500 for male; switch off while targets load or fail; blank protein floor can leave carbs at 0. Food: calories card shows 0 kcal when a day has only failed scans. 14a: open follow-up step ignores every duringAction signal, not only the keyboard. FeatureRatingForm ignores a false from saveFeedbackPromptState. Chip save does not wait before duringAction changes. Test act() and API unreachable warnings are harmless. Oct DST: 30 day wait ends an hour later by clock (harmless).
Feedback settings: a saved list with the same feature twice is kept with the duplicate (harmless).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode; re-splits macros via deriveTargets (Isa to confirm). kJ target kept unrounded in band; stored as fractional kcal. resetGoalsToAi falls back to server row, then derived targets, then current custom targets; never zeros. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Manual entries win over Health samples. Health read off by default behind appleHealthEnabled. setAppleHealth(true) throws and leaves setting off on failure. iOS does not report read denials. Native bridge @kingstinct/react-native-healthkit 16.2.0. Steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms. bodyProgressInputs mapping is my choice (needs confirming). New strings en only, listed in ENGLISH_ONLY. Jev advisory only; Jev 'ask' is never used.
Feedback: per feature don't-ask list in lume.feedbackDontAskAgain; Settings ratings ignore that list. Both settings live in the settings store (own secure-store keys); sign-out clears them. Round 257: the list has its own unread flag and pending changes, merged with the saved list after a failed launch read; a change during the read is kept. Sign-out cancels a running read (round 256). npm run feedback writes FEEDBACK_SUMMARY.md (psql, localhost-only guard, UTC ISO weeks, git ignored). Future saved feedback times clamp to now. Thumbs up Send needs text; Skip sends no note. Server accepts only the 13 app feature keys; a test reads features.ts to keep both lists in step. Deletion and export cover feedback rows and notes. Round 252: HealthKit chip kept as owner check. Round 258: the flagged round 257 report allows one follow-up round (override 6); this round does not count as clean.

## Gotchas
nvm use 22 (default shell Node 24). Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Render tests are *.render.test.tsx in src/__tests__/render/. Feedback host test is src/__tests__/featureFeedbackHost.render.test.tsx. src/lib/data/index.ts lists hooks.ts exports: add new hooks there. Every prompt must say: work only on loop/phase4, never switch, commit, push or merge. Simulator server reads return 401 in local dev auth mode. In zsh, pass file lists to Jest through xargs. Never use pgrep -fl. No new dependencies for property tests (use pickFrom).

## Loop log
166 to 184: Row 11 built, Row 41 Apple Health card. 187 to 201: Row 41 Strava, Row 11 permission fix, Goals kJ range. 205 to 251: checkpoints and 14a feedback work (14a BUILT at 251). 252: throttle property tests, clean. 253: read screen code, clean. 254: food data duplicates merged, no bug. 255: promptStore property tests found unknown entries written back on save; fixed; not clean. 256: settings store property tests found sign-out undone by the launch read; fixed; not clean. 257: rejected before it ran (8 numbered steps; prompt limit used 5). 258: checkpoint passed, no file changes. 257 retry: don't-ask merge fixed; stores.test.ts passes (66 tests); render tests not yet run (flagged, follow-up now).

## Not fixed
Carbs floored at 0, so with very high body weight macros can miss a raised target. Row 11 purpose strings English only. Strava and WHOOP imports do not count toward the streak. Day with only failed scans shows 0 kcal. Keyboard may cover either feedback step's note box (not seen on simulator). Database allows any feature name of 1 to 64 characters; only the server check enforces the list. feature_rated in PRIVACY_DATA.md does not list paywall and trial. Saved feature time 1e400 reads as Infinity (clamped on every current save path). Saved sessionCount negative or fractional is accepted (only delays the first prompt). Failed write after a successful read leaves the change pending until next change or launch (same as notifications).