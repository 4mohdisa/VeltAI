# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)

NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL. BUILT only when every numbered item is done and tested. Branch loop/phase4 only. Never switch, commit, push or merge. Usage limit is not a stop reason. Never use action ask.

## Status
BUILT: 11 (owner check pending), 36, 39 (data only), 40, 41 (owner check pending), 42.
PARTIAL: 14a (npm run feedback built; leftovers below).
Moved to body3d (BODY3D_PLAN.md): 37, 38. Never touch src/components/body.
Row 31 soak: rounds 1 to 235 done. Exit counter: 1 of 10 clean rounds. PARTIAL.
Last full checkpoint: round 234 green (tsc 0; Jest 666 suites, 5,744 tests). Go race last green at round 232 (50 packages ok).

## Next
1. Round 236 (in progress): one follow-up for the round 235 flag. Run tsc and the 14a Jest files, fix any failure, then one bug hunt read of feedback throttle and prompt store.
2. Re-audit 14a once Isa decides on the chip steps. One leftover per round.
3. Then Row 31 soak rounds on changed screens, one bug hunting method per round.
4. Next full checkpoint at round 240: include Go race and lint.
5. Row 39 item 2 only after Isa picks a weigh-in source.
6. Row 41: wire the official Connect with Strava button once Isa adds the file.
7. Stop only when the row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11 (HealthKit on app ID, prebuild, new dev build, grant and deny). ios/ is stale: npx expo prebuild --clean.
Gemini gemini-3.5-flash-lite live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro. Set E2E_EMAIL and a dev Clerk key for simulator Goals checks.
Hosted migrations and web deploy to lume.fit.
Row 41: Strava zip into assets/brand/strava; WHOOP terms and logo; Apple artwork licence.
Row 39: Isa picks weigh-in source; confirm bodyProgressInputs mapping.
Goals: confirm decisions below. Food: confirm 'Add custom food' logs to the chosen meal, then clears it.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.
Streak for imports: should Strava or WHOOP imports count?
14a: keep or drop 'What went wrong?' and 'What do you like?' steps. Accept free-text notes in the local git-ignored FEEDBACK_SUMMARY.md? Settings choices: rating from Settings ignores 'don't ask again'; sign-out clears the don't ask list and resets the switch to on; heading wording.
Feedback: confirm 'one prompt a day' is a rolling 24 hours. Confirm helper sentence, group heading wording, HealthKit listed with no chip.
Goals unconfirmed: kJ stored as fractional kcal; macros re-split on raise; raised notice wording; Set my own off until a recommendation; reset done toast with nothing to reset to.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, settings.accountDetails.loadFailed, settings.appleHealthHint, Health purpose text, gymHistory.poweredByStrava, kJ range wording. Row 11 purpose strings are en only.
14a leftovers: 'What went wrong?' and 'What do you like?' steps; HealthKit chip. es and fr for feedback strings not required (English only).
Switch read at launch: a flip before the saved value loads is overwritten by the saved value.
Subscription reads server twice. Food pull to refresh blanks rows. Duplicated followToday and selectedFoodDate. Per 100 g maths repeated in detailRescale.ts and recipeIngredient.ts. Local SLOTS and round1 in label-scan.tsx. Prettier not a gate. Muscle focus header dash while loading. Logging weight does not change profile weight (by design). Log weight refetch flashes skeleton. Health provider does not persist requested status across relaunch. Profile edit while loading allows empty name. Release builds show No plan yet (owner decision). WHOOP sessions have no label. Gym history loads at most 200 sessions. Offline sessions sit above newer server sessions until synced. Goals: target under 1,500 for male; switch off while targets load or fail; blank protein floor can leave carbs at 0 for extreme weights. Food: calories card shows 0 kcal when a day has only failed scans. Test act() and API unreachable warnings are harmless. Oct DST: 30 day wait ends an hour later by clock (harmless).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode; re-splits macros via deriveTargets (Isa to confirm). kJ target kept unrounded in band; stored as fractional kcal. resetGoalsToAi falls back to server row, then derived targets, then current custom targets; never zeros. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Manual entries win over Health samples. Health read off by default behind appleHealthEnabled. setAppleHealth(true) throws and leaves setting off on failure. iOS does not report read denials. Native bridge @kingstinct/react-native-healthkit 16.2.0. Steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms. bodyProgressInputs mapping is my choice (needs confirming). New strings en only, listed in ENGLISH_ONLY. Jev advisory only. Round 231: per feature don't ask list in lume.feedbackDontAskAgain; rating from Settings ignores the list. Round 232: 14a audit found leftovers; row PARTIAL. Round 233: npm run feedback and FEEDBACK_SUMMARY.md built (psql client, localhost-only guard, UTC ISO weeks, git ignored). Round 235: docs-only 14a line update; no tests needed. Round 236: Jev said ask 76 percent; not used because the brief forbids ask; ran the one allowed follow-up with tsc, 14a tests and a bug hunt read.

## Gotchas
nvm use 22 (default shell Node 24). Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. LUME_TEST_LIVE_AI unset. Render tests are *.render.test.tsx in src/__tests__/render/. src/lib/data/index.ts lists hooks.ts exports: add new hooks there. Prompts: one task, max 8 numbered steps. Dev builds lack native HealthKit. Never use pgrep -fl. Every prompt must say: work only on loop/phase4, never switch, commit, push or merge. Simulator server reads return 401 in local dev auth mode. In zsh, pass file lists to Jest through xargs.

## Loop log
Rounds 14 to 165: usage limits, over-sized prompts. Rounds 166 to 184: Row 11 built, Row 41 Apple Health card. Rounds 187 to 201: Row 41 Strava, Row 11 permission fix, Goals kJ range, sex-change raise. Rounds 205 to 218: checkpoints green. Rounds 225, 230, 234: full checkpoints green. Rounds 226, 228: feedback throttle review and boundary tests. Round 231: per feature don't ask control. Round 232: 14a audit, PARTIAL. Round 233: feedback summary script, fixture tests green. Round 234: checkpoint green. Round 235: 14a row line.

## Not fixed
Carbs floored at 0, so with very high body weight the macros can miss a raised target. Row 11 purpose strings are English only. Strava and WHOOP imports do not count toward the streak. Day with only failed scans shows 0 kcal on the calories card. Switch read at launch can be overwritten by the saved value.