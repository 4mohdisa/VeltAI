# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)

NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL. BUILT only when every numbered item is done and tested.
Branch loop/phase4 only. Never switch, commit, push or merge. Usage limit is not a stop reason.
Every prompt must say: work only on loop/phase4; never switch, commit, push or merge.
One task per prompt (one screen or component). Max 5 numbered steps.

## Status
BUILT: 11 (owner check pending), 36, 37, 38, 39 (data only), 40, 42.
PARTIAL: 41 (Strava card and Apple Health card done; item (c) Strava button and Powered by Strava label still open; WHOOP is an owner item; Apple icon is an owner item).
Row 31 soak: rounds 1 to 14 done.

## Next
1. Round 186: checkpoint (full tsc and full app Jest, no file changes). Report failures only.
2. Row 41 item (c): Connect with Strava button and Powered by Strava label, one component per prompt.
3. Then WHOOP and Apple icon stay on OWNER_CHECKS. When item (c) is done, mark Row 41 BUILT with owner check pending.
4. Row 31 soak rounds on screens with no round yet.
5. Full Go race gate on a checkpoint round.
6. Row 39 item 2 only after Isa picks a weigh-in source.
7. Stop only when row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

## Owner checks (OWNER_CHECKS_phase4.md, do not copy here)
- Device checks: row 23 list, row 40 snowflake, row 33 recapture, row 11 Health (enable HealthKit capability, new dev build with prebuild --clean, grant Body Mass, add weight, see it on Goals).
- es and fr for figureLabel, figureLabelBack, settings.accountDetails.loadFailed, settings.appleHealthHint (post launch).
- NSHealthShareUsageDescription en text review. ENGLISH_ONLY.
- Gemini gemini-3.5-flash-lite live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro; set E2E_EMAIL. Hosted migrations and web deploy to lume.fit.
- Row 41: WHOOP terms and logo files; Apple artwork licence once HealthKit is enabled; Strava official connect button file if not in repo.
- Row 39: Isa chooses weigh-in source. Confirm bodyProgressInputs mapping in src/lib/body/progress.ts.
- Product decisions listed in OWNER_CHECKS_phase4.md.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.

## Parked (post launch)
Subscription reads server record twice. Food tab pull to refresh blanks rows. Duplicated followToday and selectedFoodDate. Per 100 g maths repeated in detailRescale.ts and recipeIngredient.ts. Local SLOTS and round1 in label-scan.tsx. Test act() warnings. Prettier not a gate. Sex-matched figures. Muscle focus header dash while loading. Logging weight does not change profile weight (by design). Log weight refetch flashes skeleton. Blank ft/in has no black border. Body type cards could use BodyFigure decorative prop. Health body mass tested only against mock. Health provider does not persist requested status across relaunch. Health permission failure still turns the setting on and shows Connected with no data (fix to error state). settingsAppleHealth render test prints a console block on first run. Streak test label numbering. Profile edit while loading or failed allows empty name. Release builds show 'No plan yet' on Today's plan (owner decision). Soak record lags repo. Switch moves only after iOS permission sheet closes; second tap not blocked during sheet. Any new Health screen must call getHealthProvider again on setting change. Health purpose text in es and fr (ENGLISH_ONLY). Stale ios/ directory warning in SUBMISSION_READINESS.md section 6 is out of date.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Muscle heat map uses volume share, decorative for screen readers. Custom with no measurements stores zero targets (logged). Jev advisory only. Usage limit is not a stop reason. New strings en only, listed in ENGLISH_ONLY. Same-day: latest entry is chart point. Manual entries win over Health samples on same day. Health read off by default behind appleHealthEnabled. Weight sent in unit typed; failed save not queued offline. Row 41: no WHOOP file without Isa's terms. Strava logo kept in assets/brand/strava. Strava official button not drawn as a substitute; download goes to owner checks. bodyProgressInputs mapping (Deurenberg estimate, body type offsets, training volume 0 to 1 share) is my choice, needs confirming. Steps read only; 5 hour limit resets 4:40am Adelaide. Rows 37 and 38 moved to 3D project (BODY3D_PLAN.md, branch body3d): do not touch src/components/body, assets/body3d or body figure code. Row 39 is data only, no drawing. Settings cuisines use clay images. Row 42 Continue disabled until measurements are valid. HealthKit interface is read only, five read types (steps, activeEnergy, bodyMass, workouts, distanceWalkingRunning), no write type. Native read errors return empty data. getHealthProvider selects real provider only when appleHealthEnabled and module available. Settings switch asks permission before turning on; off calls resetRequested. Native bridge is @kingstinct/react-native-healthkit 16.2.0, not our own Swift module. Health plugin options: NSHealthUpdateUsageDescription false, background false (read only).

## Gotchas
nvm use 22. Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. LUME_TEST_LIVE_AI unset. Render tests are *.render.test.tsx in src/__tests__/render/ (never under src/app/). src/lib/data/index.ts lists hooks.ts exports by name: add new hooks there. Keep prompts to one task and one component.

## Loop log
Rounds 14 to 165: repeated 5 hour usage limits, a missing branch rule (round 80), over-sized prompts (rounds 128, 132). No stop.
Rounds 166 to 172: checkpoints and Row 11 steps 1 and 2.
Round 173: read-only cleanup of appleHealth.ts.
Round 175 to 177: Row 11 steps 3a, 3b, 4.
Round 179: sign out clears Health requested status.
Round 181: Apple Health switch hidden until provider available.
Round 182: HealthKit bridge landed, 111 tests, tsc, lint, JS bundle pass.
Round 183: Node 22 lock check, SUBMISSION_READINESS section 6 update, Row 11 BUILT with owner check pending.
Round 184: Row 41 Apple Health card added (Unavailable, Not connected, Connected), 127 tests pass, tsc and eslint clean. Still PARTIAL: item (c) open.
Round 185: Row 41 item (c) started, then rejected for being more than one component. Jev: run 73%.
Round 186: checkpoint requested (full tsc and full app Jest, no file changes). Loop note said the round 185 prompt was rejected; rewritten as one task.