# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)

NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL. BUILT only when every numbered item is done and tested. Branch loop/phase4 only. Never use action ask.
Prompts: max 5 numbered steps, one row step per prompt, up to 3 screens of one kind.

## Status
BUILT: 11 (owner check pending), 14a, 36, 39 (data only), 40, 41 (owner check pending), 42.
PARTIAL: 31 (soak).
Moved to body3d (BODY3D_PLAN.md): 37, 38. Never touch src/components/body.
Row 31 soak: rounds 1 to 252 done. Exit counter: 1 of 10 clean rounds (252 clean).
Last checkpoint (round 251): tsc 0; Jest 666 suites, 5,767 tests. Go race ok (50 packages). Lint 0.

## Next
1. Row 31 soak, one bug hunting method per round. Round 253: read screen code (FeatureFeedbackChip, host, FeatureRatingForm, canRateFeature 24 hour block vs decisions). 254: property tests on promptStore.ts (corrupt records, unknown keys, failed reads). 255: review Phase 4 diff for duplicates. 256: property tests on data logic. Then repeat. Reset the counter to 0 on any new bug.
2. Row 39 item 2 only after Isa picks a weigh-in source. Row 41: wire official Connect with Strava once Isa adds the file.
3. Stop only when row 31 exit rule met and no row is DIFFERENT or PARTIAL.

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11 (HealthKit on app ID, prebuild, new dev build, grant and deny). ios/ is stale: npx expo prebuild --clean.
14a device: check both chip steps on a phone, including keyboard over the note box. HealthKit chip waits on Isa's answer (listed with no chip) and Row 11.
Gemini gemini-3.5-flash-lite live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro. Set E2E_EMAIL and a dev Clerk key for simulator checks.
Hosted migrations and web deploy to lume.fit.
Row 41: Strava zip into assets/brand/strava; WHOOP terms and logo; Apple artwork licence.
Row 39: Isa picks weigh-in source; confirm bodyProgressInputs mapping.
Goals and Food: confirm decisions below; confirm 'Add custom food' logs to chosen meal then clears it.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.
Streak for imports: should Strava or WHOOP imports count?
Feedback: accept three round 245 test edits; approve 'What do you like?' and thumbs down reason wording; confirm paywall and trial on server allowlist; HealthKit listed with no chip; decide feedback retention (PRIVACY_DATA.md says owner to decide); confirm 'one prompt a day' is rolling 24 hours; helper sentence and group heading wording; rating from Settings ignores 'don't ask again'; sign-out clears the don't ask list and resets the switch to on.
Goals unconfirmed: kJ stored as fractional kcal; macros re-split on raise; raised notice wording; Set my own off until a recommendation; reset done toast with nothing to reset to.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, settings.accountDetails.loadFailed, settings.appleHealthHint, Health purpose text, gymHistory.poweredByStrava, kJ range wording. Row 11 purpose strings are en only. 14a: es and fr for feedback strings not required. feature_rated in PRIVACY_DATA.md does not list paywall and trial.
Subscription reads server twice. Food pull to refresh blanks rows. Duplicated followToday and selectedFoodDate. Per 100 g maths repeated in detailRescale.ts and recipeIngredient.ts. Local SLOTS and round1 in label-scan.tsx. Prettier not a gate. Muscle focus header dash while loading. Logging weight does not change profile weight (by design). Log weight refetch flashes skeleton. Health provider does not persist requested status across relaunch. Profile edit while loading allows empty name. Release builds show No plan yet (owner decision). WHOOP sessions have no label. Gym history loads at most 200 sessions. Offline sessions sit above newer server sessions until synced. Goals: target under 1,500 for male; switch off while targets load or fail; blank protein floor can leave carbs at 0. Food: calories card shows 0 kcal when a day has only failed scans. Test act() and API unreachable warnings are harmless. Oct DST: 30 day wait ends an hour later by clock (harmless).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode; re-splits macros via deriveTargets (Isa to confirm). kJ target kept unrounded in band; stored as fractional kcal. resetGoalsToAi falls back to server row, then derived targets, then current custom targets; never zeros. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Manual entries win over Health samples. Health read off by default behind appleHealthEnabled. setAppleHealth(true) throws and leaves setting off on failure. iOS does not report read denials. Native bridge @kingstinct/react-native-healthkit 16.2.0. Steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms. bodyProgressInputs mapping is my choice (needs confirming). New strings en only, listed in ENGLISH_ONLY. Jev advisory only; Jev 'ask' is never used.
Feedback: per feature don't-ask list in lume.feedbackDontAskAgain; rating from Settings ignores the list. Both feedback settings live only in the settings store (own secure-store keys); sign-out clears them. npm run feedback writes FEEDBACK_SUMMARY.md (psql, localhost-only guard, UTC ISO weeks, git ignored). Future saved feedback times clamp to now. Thumbs up Send needs text; Skip sends no note. Server feedback route accepts only the 13 app feature keys; a test reads src/lib/feedback/features.ts to keep both lists in step. Deletion and export cover feedback rows and notes. Round 252: 14a HealthKit chip kept as owner check, not built. Round 253: kept planned method order (read screen code) over the suggested promptStore test.

## Gotchas
nvm use 22 (default shell Node 24). Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. LUME_TEST_LIVE_AI unset. Render tests are *.render.test.tsx in src/__tests__/render/. Feedback host test is src/__tests__/featureFeedbackHost.render.test.tsx. src/lib/data/index.ts lists hooks.ts exports: add new hooks there. Every prompt must say: work only on loop/phase4, never switch, commit, push or merge. Simulator server reads return 401 in local dev auth mode. In zsh, pass file lists to Jest through xargs. Never use pgrep -fl. The new throttle property test is in src/lib/feedback/ (not src/__tests__/); it goes through the app transform, harmless.

## Loop log
166 to 184: Row 11 built, Row 41 Apple Health card. 187 to 201: Row 41 Strava, Row 11 permission fix, Goals kJ range. 205 to 246: checkpoints and 14a feedback work. 248 to 250: throttle, route allowlist, deletion and export audit. 251: 14a final gates passed, 14a BUILT. 252: throttle property tests (5 properties, 4 mutations caught), clean. 253: read screen code round (planned).

## Not fixed
Carbs floored at 0, so with very high body weight macros can miss a raised target. Row 11 purpose strings are English only. Strava and WHOOP imports do not count toward the streak. Day with only failed scans shows 0 kcal on the calories card. A feedback setting changed after the launch read has finished, but before the save reaches storage, can still be overwritten on the next launch. Keyboard may cover either feedback step's note box on a real screen (not yet seen on simulator). Database allows any feature name of 1 to 64 characters; only the server check enforces the list. canRateFeature applies the 24 hour limit to Settings ratings (round 253 checks whether this is intended). feature_rated in PRIVACY_DATA.md does not list paywall and trial.