# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)

NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL. BUILT only when every numbered item is done and tested. Branch loop/phase4 only. Never switch, commit, push or merge. Usage limit is not a stop reason.

## Status
BUILT: 11 (owner check pending), 36, 39 (data only), 40, 41 (owner check pending), 42.
Moved to body3d (BODY3D_PLAN.md): 37, 38. Never touch src/components/body.
Row 31 soak: rounds 1 to 216 done. Checkpoint 215 green (tsc 0, 664 suites, 5,718 tests, Go race ok, 50 packages). Round 216 fixed a Goals re-tap bug (tapping the selected option sent a save). Exit rule not met.

## Next
1. Round 217 (running now): SegmentedField re-tap guard only, plus its test. Prompt rewritten to 5 steps after rejection. Targeted Jest only. Goals guards stay.
2. Round 218: soak on Food tab (one screen).
3. Round 219: Settings feedback throttle and full checkpoint (tsc, full Jest, Go race).
4. Row 39 item 2 only after Isa picks a weigh-in source.
5. Row 41: wire official Connect with Strava button once Isa adds the file.
6. Simulator soak (after npx expo prebuild --clean) only in a dedicated round with time to spare.
7. Round 220 onward: remove Goals re-tap guards only if a SegmentedField test shows them redundant.
8. Stop only when row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

## Owner checks (OWNER_CHECKS_phase4.md)
Device checks: rows 23, 40, 33, 11 (Health: HealthKit on app ID, prebuild, new dev build, grant and deny). ios/ is stale: npx expo prebuild --clean. Gemini gemini-3.5-flash-lite live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro; set E2E_EMAIL. Hosted migrations and web deploy to lume.fit. Row 41: Strava zip into assets/brand/strava; WHOOP terms and logo; Apple artwork licence. Row 39: Isa picks weigh-in source; confirm bodyProgressInputs mapping. Goals: confirm the decisions below.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens. Streak for imports: should Strava or WHOOP imports count? Official Connect with Strava button file: Isa must add it (plain text label until then). Goals unconfirmed: kJ stored as fractional kcal; macros re-split on raise; raised notice wording; Set my own off until a recommendation. Goals: 'reset done' toast shows with nothing to reset to (Isa to decide wording or disabled state).

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, settings.accountDetails.loadFailed, settings.appleHealthHint, Health purpose text, gymHistory.poweredByStrava, kJ range wording. Row 11 purpose strings are en only. Subscription reads server twice. Food pull to refresh blanks rows. Duplicated followToday and selectedFoodDate. Per 100 g maths repeated in detailRescale.ts and recipeIngredient.ts. Local SLOTS and round1 in label-scan.tsx. Prettier not a gate. Muscle focus header dash while loading. Logging weight does not change profile weight (by design). Log weight refetch flashes skeleton. Health provider does not persist requested status across relaunch. Profile edit while loading allows empty name. Release builds show 'No plan yet' (owner decision). WHOOP sessions have no label. Gym history loads at most 200 sessions. Offline sessions sit above newer server sessions until synced. Goals: target under 1,500 for male; switch off while targets load or fail. Goals: blank protein floor can leave carbs at 0 for extreme weights (backend formula mirrored). Test act() warnings and 'API unreachable' warnings from unmocked reads (harmless). Other screens using SegmentedField: re-tap check in round 217.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode; raised custom target re-splits macros via deriveTargets (Isa to confirm). kJ target kept unrounded in band; stored as fractional kcal. resetGoalsToAi falls back to server row, then derived targets, then current custom targets; never zeros. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Set my own off while no recommendation (Isa to confirm). Same-day: latest entry is chart point. Manual entries win over Health samples. Health read off by default behind appleHealthEnabled. setAppleHealth(true) throws and leaves setting off on failure. iOS does not report read denials. Native bridge @kingstinct/react-native-healthkit 16.2.0. Steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms. bodyProgressInputs mapping is my choice (needs confirming). New strings en only, listed in ENGLISH_ONLY. Jev advisory only. Round 217: SegmentedField root-cause fix, Goals guards kept unless redundant. Prompt for 217 rejected twice (two components; then 8 steps). Rewritten to 5 steps, one component.

## Gotchas
nvm use 22 (default shell Node 24). Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. LUME_TEST_LIVE_AI unset. Render tests are *.render.test.tsx in src/__tests__/render/. src/lib/data/index.ts lists hooks.ts exports: add new hooks there. Prompts: one task, max 5 numbered steps, one component or one screen per round. Dev builds lack native HealthKit: prebuild and new build needed. Every prompt must say: work only on loop/phase4, never switch, commit, push or merge. Full suite only at checkpoints (odd rounds from 219).

## Loop log
Rounds 14 to 165: usage limits, over-sized prompts. Rounds 166 to 184: Row 11 built, Row 41 Apple Health card. Rounds 187 to 201: Row 41 Strava, Row 11 permission fix, Goals kJ range, sex-change raise. Rounds 205 to 215 (odd): full checkpoints green. Round 216: Goals re-tap bug fixed on Goals only. Round 217: first attempt rejected (two components); second attempt rejected (8 steps, max 5); third attempt is 5 steps, SegmentedField only.