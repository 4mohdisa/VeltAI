# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)

NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL. BUILT only when every numbered item is done and tested.
Branch loop/phase4 only. Never switch, commit, push or merge. Usage limit is not a stop reason.
One task per prompt. Max 5 numbered steps per prompt. Every prompt must say to work only on loop/phase4.

## Status
BUILT: 11 (owner check pending), 36, 37, 38, 39 (data only), 40, 41 (owner check pending), 42.
PARTIAL: none.
Row 31 soak: rounds 1 to 206 done. Exit rule (10 clean rounds in a row) not met. Clean streak: 0.
Round 206: Goals notice for raised custom target (en only). Checkpoint pending.

## Next
1. Round 207: full checkpoint (tsc and full Jest), settings store changed in 206.
2. Goals: macro grams not adjusted when a custom calorie target is raised; the macros-don't-match hint can show next to the notice.
3. Goals: 6,277 kJ saves as 1,500 kcal and shows 6,276.
4. Row 31 soak rounds on Goals save path, Food tab and Settings (feedback throttle).
5. Full Go race gate on a checkpoint round.
6. Row 39 item 2 only after Isa picks a weigh-in source.
7. Row 41: wire official Connect with Strava button once Isa adds the file.
8. Stop only when the row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

## Owner checks (OWNER_CHECKS_phase4.md, do not copy here)
- Device checks: row 23 list, row 40 snowflake, row 33 recapture, row 11 Health (HealthKit on app ID, prebuild clean, new dev build, grant and deny).
- SUBMISSION_READINESS.md section 6: ios/ is stale; fix is npx expo prebuild --clean.
- es and fr for figureLabel, figureLabelBack, settings.accountDetails.loadFailed, settings.appleHealthHint, Health purpose text (post launch).
- Row 11 purpose strings are en only (ENGLISH_ONLY). NSHealthShareUsageDescription en text review.
- Gemini gemini-3.5-flash-lite live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro; set E2E_EMAIL. Hosted migrations and web deploy to lume.fit.
- Row 41: official Connect with Strava button zip into assets/brand/strava; WHOOP terms and logo files; Apple artwork licence.
- Row 39: Isa chooses weigh-in source. Confirm bodyProgressInputs mapping in src/lib/body/progress.ts.
- Goals: Isa to confirm Set my own is blocked until measurements exist; confirm calorie raised notice wording and that it stays until edit or reset.
- Product decisions listed in OWNER_CHECKS_phase4.md.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.
Streak for imports: should a Strava or WHOOP import count toward the streak? Isa decides; do not retry.
Official Connect with Strava button file (zip into assets/brand/strava): Isa must add it. Do not retry. Use the plain text label.

## Parked (post launch)
Subscription reads server record twice. Food tab pull to refresh blanks rows. Duplicated followToday and selectedFoodDate. Per 100 g maths repeated in detailRescale.ts and recipeIngredient.ts. Local SLOTS and round1 in label-scan.tsx. Test act() warnings in other files. Prettier not a gate. Sex-matched figures. Muscle focus header dash while loading. Logging weight does not change profile weight (by design). Log weight refetch flashes skeleton. Blank ft/in has no black border. Body type cards could use BodyFigure decorative prop. Health body mass tested only against mock. Health provider does not persist requested status across relaunch. Streak test label numbering. Profile edit while loading or failed allows empty name. Release builds show 'No plan yet' on Today's plan (owner decision). Soak record lags repo. Switch moves only after iOS permission sheet closes. Any new Health screen must call getHealthProvider again on setting change. Health purpose text in es and fr (ENGLISH_ONLY). WHOOP sessions have no strava style flag or label. gymHistory.poweredByStrava has no es or fr. Gym history loads at most 200 sessions with no older paging. Offline sessions from earlier days sit above newer server sessions until synced. Kilojoule users: check the Goals error wording in es and fr later. Goals: a target under 1,500 for a male profile; the switch is off while targets are loading or failed. Goals: macro grams are not raised with the calorie target after a sex change; the macros-don't-add-up hint shows until the user adjusts them. Goals: a kJ target one above the floor (6,277) saves as 1,500 kcal and shows 6,276 (whole kcal storage).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode (recommended targets are floored where calculated). Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Muscle heat map uses volume share, decorative for screen readers. Custom with no measurements stores zero targets (logged). Jev advisory only. Usage limit is not a stop reason. New strings en only, listed in ENGLISH_ONLY. Same-day: latest entry is chart point. Manual entries win over Health samples on same day. Health read off by default behind appleHealthEnabled. Weight sent in unit typed; failed save not queued offline. Row 41: no WHOOP file without Isa's terms. Strava logo kept in assets/brand/strava. Strava official button not drawn as substitute: plain text label if file missing. Powered by Strava label driven by strava flag from ListSessions, English only. bodyProgressInputs mapping (Deurenberg estimate, body type offsets, training volume 0 to 1 share) is my choice, needs confirming. Steps read only; 5 hour limit resets 4:40am Adelaide. Rows 37 and 38 moved to 3D project (BODY3D_PLAN.md, branch body3d): do not touch src/components/body, assets/body3d or body figure code. Row 39 is data only, no drawing. Settings cuisines use clay images. Row 42 Continue disabled until measurements are valid. HealthKit interface is read only, five read types. Native read errors return empty data. getHealthProvider selects real provider only when appleHealthEnabled and module available. Settings switch asks permission before turning on; off calls resetRequested. setAppleHealth(true) throws and leaves setting off when HealthKit returns false or throws. iOS does not report read denials, so denial shows as connected with no data. Native bridge is @kingstinct/react-native-healthkit 16.2.0. Set my own goal mode is off while there is no recommendation. Round 200: test title fix. Round 202: kJ range message uses goals.caloriesRange (en only). Round 204: kJ floor check compares unrounded kcal. Round 206: calorie raised notice in Set my own mode only (goals.calorieRaised, en only), cleared on calorie edit, reset or sign out.

## Gotchas
nvm use 22 (default shell is Node 24). Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. LUME_TEST_LIVE_AI unset. Render tests are *.render.test.tsx in src/__tests__/render/ (never under src/app/). src/lib/data/index.ts lists hooks.ts exports by name: add new hooks there. Keep prompts to one task, max 5 steps. Existing dev builds lack the native HealthKit module: prebuild and new build needed. ios/ is stale: npx expo prebuild --clean before any local build. Goals render suite can print console output when run with others; source not found.

## Loop log
Rounds 14 to 165: repeated usage limits, a missing branch rule (round 80), over-sized prompts. No stop.
Rounds 166 to 184: Row 11 built, Row 41 Apple Health card.
Round 186: checkpoint passed (664 suites, 5700 tests).
Rounds 187 to 195: Row 41 Strava button and label, backend strava field, Row 11 permission fix, act() fix, docs.
Rounds 196 to 198: Row 31 soak. Logging gym today keeps other sessions; Goals zero target without measurements blocked.
Rounds 199 to 200: stale 'Connect Strava' title fixed.
Round 201: full checkpoint green (664 suites, 5,700 tests, tsc 0).
Rounds 202 to 204: Goals kJ range message, custom target raised after sex change, kJ floor on unrounded kcal.
Round 205: full checkpoint green (664 suites, 5,709 tests, tsc 0).
Round 206: Goals notice for raised custom target (3 suites green, tsc 0).
Round 207: in progress (full checkpoint).