# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)

NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL. BUILT only when every numbered item is done and tested. Branch loop/phase4 only. Never switch, commit, push or merge. Usage limit is not a stop reason. Never use action ask.

## Status
BUILT: 11 (owner check pending), 36, 39 (data only), 40, 41 (owner check pending), 42.
PARTIAL: 14a (all controls built in round 231; BUILT after checkpoint green and checklist audit).
Moved to body3d (BODY3D_PLAN.md): 37, 38. Never touch src/components/body.
Row 31 soak: rounds 1 to 231 done. Exit counter: 1 of 10 clean rounds. PARTIAL.
Last full checkpoint: round 230 green (tsc 0; Jest 665 suites, 5,728 tests; Go race uncached 50 packages ok, 10 no test files).

## Next
1. Round 232: full checkpoint (tsc, Jest, Go race) and 14a checklist audit. BUILT only if every item is present.
2. Round 233 on: soak rounds on changed screens, one bug hunting method per round.
3. Row 39 item 2 only after Isa picks a weigh-in source.
4. Row 41: wire the official Connect with Strava button once Isa adds the file.
5. Simulator soak only in a dedicated round, after npx expo prebuild --clean.
6. Stop only when the row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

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
Feedback: confirm 'one prompt a day' is a rolling 24 hours. Confirm helper sentence, sign-out clearing the don't ask list and resetting the switch to on, rating still working with the switch off, rating ignoring 'don't ask' (reverses earlier rule), group heading wording, HealthKit listed with no chip.
Goals unconfirmed: kJ stored as fractional kcal; macros re-split on raise; raised notice wording; Set my own off until a recommendation; reset done toast with nothing to reset to.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, settings.accountDetails.loadFailed, settings.appleHealthHint, Health purpose text, gymHistory.poweredByStrava, kJ range wording. Row 11 purpose strings are en only.
Switch read at launch: a flip before the saved value loads is overwritten by the saved value.
Subscription reads server twice. Food pull to refresh blanks rows. Duplicated followToday and selectedFoodDate. Per 100 g maths repeated in detailRescale.ts and recipeIngredient.ts. Local SLOTS and round1 in label-scan.tsx. Prettier not a gate. Muscle focus header dash while loading. Logging weight does not change profile weight (by design). Log weight refetch flashes skeleton. Health provider does not persist requested status across relaunch. Profile edit while loading allows empty name. Release builds show No plan yet (owner decision). WHOOP sessions have no label. Gym history loads at most 200 sessions. Offline sessions sit above newer server sessions until synced. Goals: target under 1,500 for male; switch off while targets load or fail; blank protein floor can leave carbs at 0 for extreme weights. Food: calories card shows 0 kcal when a day has only failed scans. Test act() and API unreachable warnings are harmless. Oct DST: 30 day wait ends an hour later by clock (harmless).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode; raised custom target re-splits macros via deriveTargets (Isa to confirm). kJ target kept unrounded in band; stored as fractional kcal. resetGoalsToAi falls back to server row, then derived targets, then current custom targets; never zeros. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Set my own off while no recommendation (Isa to confirm). Same-day: latest entry is chart point. Manual entries win over Health samples. Health read off by default behind appleHealthEnabled. setAppleHealth(true) throws and leaves setting off on failure. iOS does not report read denials. Native bridge @kingstinct/react-native-healthkit 16.2.0. Steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms. bodyProgressInputs mapping is my choice (needs confirming). New strings en only, listed in ENGLISH_ONLY. Jev advisory only. Round 217: SegmentedField root-cause fix. Round 219: Goals guards removed, covered by SegmentedField re-tap test. Round 221: Food custom-food link passes the meal. Round 224: chosen meal cleared after custom food is logged. Round 227: 14a controls requested as two components; rejected. Round 229: 'Ask me for feedback' switch built. Round 231: per feature don't ask list in settings store (lume.feedbackDontAskAgain), not the prompt record, because the rating form overwrote it; rating from Settings ignores the list (14a step 3). 6 Round 232: 14a BUILT only if audit and checkpoint pass.

## Gotchas
nvm use 22 (default shell Node 24). Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. LUME_TEST_LIVE_AI unset. Render tests are *.render.test.tsx in src/__tests__/render/ (SegmentedField test sits in src/components/forms/). src/lib/data/index.ts lists hooks.ts exports: add new hooks there. Prompts: one task, max 5 numbered steps, one component per prompt. Dev builds lack native HealthKit: prebuild and new build needed. Never use pgrep -fl. Every prompt must say: work only on loop/phase4, never switch, commit, push or merge. The app runs in local dev auth mode, so server reads return 401 in the simulator.

## Loop log
Rounds 14 to 165: usage limits, over-sized prompts. Rounds 166 to 184: Row 11 built, Row 41 Apple Health card. Rounds 187 to 201: Row 41 Strava, Row 11 permission fix, Goals kJ range, sex-change raise. Rounds 205 to 218: checkpoints green. Round 225: full checkpoint green. Round 226: feedback throttle review, no bug. Round 228: throttle boundary tests. Round 230: checkpoint green. Round 231: per feature don't ask control built (store, Help and feedback switches, tests: 8 suites and 221 tests, wider 71 suites and 933 tests green).

## Not fixed
Carbs floored at 0, so with very high body weight the macros can miss a raised target. Row 11 says purpose strings are in all languages, but they are English only. Strava and WHOOP imports do not count toward the streak. Day with only failed scans shows 0 kcal on the calories card. Switch read at launch can be overwritten by the saved value.