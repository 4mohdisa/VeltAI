# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)

NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL. BUILT only when every numbered item is done and tested.
Branch loop/phase4 only. Never switch, commit, push or merge. Usage limit is not a stop reason.
One task per prompt. Max 8 numbered steps per prompt (Isa 26 Nov). Every prompt must say to work only on loop/phase4.

## Status
BUILT: 11 (owner check pending), 36, 37, 38, 39 (data only), 40, 41 (owner check pending), 42.
PARTIAL: none.
Row 31 soak: rounds 1 to 198 done. Round 198: Goals fix in goals.tsx (Set my own switch off while no measurements). Exit rule (10 clean rounds in a row) not met.
Round 199: scheduled checkpoint (full tsc and full Jest, no file changes).

## Next
1. Round 199: checkpoint. Record tsc and Jest counts and any failures.
2. Fix any failures from the checkpoint in a separate round (one task).
3. Row 31 soak rounds on Goals save path, Food tab and Settings (feedback throttle).
4. Goals follow-ups (not fixed): kJ users see the kcal range in the error message; a custom target of 1,200 to 1,499 kcal stays under the floor if sex changes to male; the switch is off while targets are loading or failed.
5. Full Go race gate on a checkpoint round.
6. Row 39 item 2 only after Isa picks a weigh-in source.
7. Row 41: wire the official Connect with Strava button once Isa adds the file; record source and SHA-256 in BRAND_ASSETS.md.
8. Stop only when row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

## Owner checks (OWNER_CHECKS_phase4.md, do not copy here)
- Device checks: row 23 list, row 40 snowflake, row 33 recapture, row 11 Health (HealthKit on app ID, prebuild clean, new dev build, grant and deny). Deny expected: switch turns on with no data.
- SUBMISSION_READINESS.md section 6: ios/ is stale; fix is npx expo prebuild --clean (no rm -rf).
- es and fr for figureLabel, figureLabelBack, settings.accountDetails.loadFailed, settings.appleHealthHint, Health purpose text (post launch).
- NSHealthShareUsageDescription en text review. ENGLISH_ONLY.
- Gemini gemini-3.5-flash-lite live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro; set E2E_EMAIL. Hosted migrations and web deploy to lume.fit.
- Row 41: official Connect with Strava button zip into assets/brand/strava; WHOOP terms and logo files; Apple artwork licence.
- Row 39: Isa chooses weigh-in source. Confirm bodyProgressInputs mapping in src/lib/body/progress.ts.
- Goals: Isa to confirm that Set my own is blocked until measurements exist (round 198 decision).
- Product decisions listed in OWNER_CHECKS_phase4.md.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.
Streak for imports: should a Strava or WHOOP import count toward the streak? Today it shows in history but the day stays 'not logged'. Isa decides; do not retry.

## Parked (post launch)
Subscription reads server record twice. Food tab pull to refresh blanks rows. Duplicated followToday and selectedFoodDate. Per 100 g maths repeated in detailRescale.ts and recipeIngredient.ts. Local SLOTS and round1 in label-scan.tsx. Test act() warnings in other files. Prettier not a gate. Sex-matched figures. Muscle focus header dash while loading. Logging weight does not change profile weight (by design). Log weight refetch flashes skeleton. Blank ft/in has no black border. Body type cards could use BodyFigure decorative prop. Health body mass tested only against mock. Health provider does not persist requested status across relaunch. Streak test label numbering. Profile edit while loading or failed allows empty name. Release builds show 'No plan yet' on Today's plan (owner decision). Soak record lags repo. Switch moves only after iOS permission sheet closes; second tap not blocked during sheet. Any new Health screen must call getHealthProvider again on setting change. Health purpose text in es and fr (ENGLISH_ONLY). WHOOP sessions have no strava style flag or label (database uses whoop_workout_id). gymHistory.poweredByStrava has no es or fr. Gym history loads at most 200 sessions with no older paging. Offline sessions from earlier days sit above newer server sessions until synced.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Muscle heat map uses volume share, decorative for screen readers. Custom with no measurements stores zero targets (logged). Jev advisory only. Usage limit is not a stop reason. New strings en only, listed in ENGLISH_ONLY. Same-day: latest entry is chart point. Manual entries win over Health samples on same day. Health read off by default behind appleHealthEnabled. Weight sent in unit typed; failed save not queued offline. Row 41: no WHOOP file without Isa's terms. Strava logo kept in assets/brand/strava. Strava official button not drawn as substitute: plain text label if file missing. Powered by Strava label driven by strava flag from ListSessions, English only. bodyProgressInputs mapping (Deurenberg estimate, body type offsets, training volume 0 to 1 share) is my choice, needs confirming. Steps read only; 5 hour limit resets 4:40am Adelaide. Rows 37 and 38 moved to 3D project (BODY3D_PLAN.md, branch body3d): do not touch src/components/body, assets/body3d or body figure code. Row 39 is data only, no drawing. Settings cuisines use clay images. Row 42 Continue disabled until measurements are valid. HealthKit interface is read only, five read types. Native read errors return empty data. getHealthProvider selects real provider only when appleHealthEnabled and module available. Settings switch asks permission before turning on; off calls resetRequested. setAppleHealth(true) throws and leaves setting off when HealthKit returns false or throws. iOS does not report read denials, so denial shows as connected with no data. Native bridge is @kingstinct/react-native-healthkit 16.2.0. Health purpose text and new strings stay English only (Isa's 25 Nov override). Round 198: Set my own goal mode is off while there is no recommendation (no measurements), so no zero target is saved.

## Gotchas
nvm use 22 (default shell is Node 24). Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. LUME_TEST_LIVE_AI unset. Render tests are *.render.test.tsx in src/__tests__/render/ (never under src/app/). src/lib/data/index.ts lists hooks.ts exports by name: add new hooks there. Keep prompts to one task, max 8 steps. Existing dev builds lack the native HealthKit module: prebuild and new build needed.

## Loop log
Rounds 14 to 165: repeated 5 hour usage limits, a missing branch rule (round 80), over-sized prompts (rounds 128, 132). No stop.
Rounds 166 to 184: Row 11 built, Row 41 Apple Health card.
Round 186: checkpoint passed. tsc 0 errors, Jest 664 of 664 suites and 5693 of 5693 tests.
Rounds 187 to 191: Row 41 Strava button and label, backend strava field, Row 11 permission failure fix.
Rounds 192 to 195: act() fix, docs fixes, Row 11 and Row 41 status confirmed.
Round 196: Row 31 soak on gym history and Strava label. No bug found.
Round 197: Row 31 soak on gymStore.ts same-day logging. Bug fixed: logGymSession keeps today's rows.
Round 198: Row 31 soak on Goals. Bug fixed: Set my own with no measurements saved a zero target. Switch now off without measurements. One render test added (7 of 7 pass; 18 Goals render suites, 140 tests pass). Decision for Isa recorded.
Round 199: scheduled checkpoint (full tsc and full Jest, no changes).