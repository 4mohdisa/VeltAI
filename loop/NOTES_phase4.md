# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)

NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL. BUILT only when every numbered item is done and tested.
Branch loop/phase4 only. Never switch, commit, push or merge. Usage limit is not a stop reason.
Every prompt must say: work only on loop/phase4; never switch, commit, push or merge.
One component per prompt. Max 5 numbered steps.

## Status
BUILT: 36, 37, 38, 39 (data only), 40, 42.
PARTIAL: 41 (Strava done; WHOOP waits on Isa's terms; Apple Health waits on row 11).
Row 11 PARTIAL: steps 1, 2, 3a, 3b, 4 done; sign out clears Health requested status (round 179). Native bridge not built (no module, no entitlement, no Info.plist text).
Row 31 soak: rounds 1 to 14 done.

## Next
1. Round 181: hide Settings Apple Health switch unless the real provider is available (Row 11).
2. Row 11 native bridge: pick the maintained HealthKit library (decided round 181), add it with the HealthKit entitlement, getSteps, getBodyMass, read only permission request, NSHealthShareUsageDescription in the same change. Device check is an owner check.
3. Checkpoint (tsc, full Jest) when usage allows.
4. Row 41 Apple Health part after row 11.
5. Row 31 soak rounds on screens with no round yet.
6. Full Go race gate on a checkpoint round.
7. Row 39 item 2 only after Isa picks a weigh-in source.
8. Stop only when row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

## Owner checks (OWNER_CHECKS_phase4.md, do not copy here)
- Device checks: row 23 list, row 40 snowflake, row 33 recapture, row 11 Health (enable, grant Body Mass, add weight, see it on Goals).
- es and fr for figureLabel, figureLabelBack, settings.accountDetails.loadFailed, settings.appleHealthHint (post launch).
- NSHealthShareUsageDescription en text (with the bridge), es and fr or ENGLISH_ONLY.
- Gemini gemini-3.5-flash-lite live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro; set E2E_EMAIL. Hosted migrations and web deploy to lume.fit.
- Row 41: WHOOP terms and logo files; Apple artwork licence once HealthKit is enabled.
- Row 39: Isa chooses weigh-in source. Confirm bodyProgressInputs mapping in src/lib/body/progress.ts.
- Product decisions listed in OWNER_CHECKS_phase4.md.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.

## Parked (post launch)
Subscription reads server record twice. Food tab pull to refresh blanks rows. Duplicated followToday and selectedFoodDate. Per 100 g maths repeated in detailRescale.ts and recipeIngredient.ts. Local SLOTS and round1 in label-scan.tsx. Test act() warnings. Prettier not a gate. Sex-matched figures. Muscle focus header dash while loading. Logging weight does not change profile weight (by design). Log weight refetch flashes skeleton. Blank ft/in has no black border. Body type cards could use BodyFigure decorative prop. Health body mass tested only against mock. Health provider does not persist requested status across relaunch. Strava Connect and Powered by Strava not wired. Streak test label numbering. Profile edit while loading or failed allows empty name. Release builds show 'No plan yet' on Today's plan (owner decision). Soak record lags repo. Switch moves only after iOS permission sheet closes; second tap not blocked during sheet. Any new Health screen must call getHealthProvider again on setting change.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Muscle heat map uses volume share, decorative for screen readers. Custom with no measurements stores zero targets (logged). Jev advisory only. Usage limit is not a stop reason. New strings en only, listed in ENGLISH_ONLY. Same-day: latest entry is chart point. Manual entries win over Health samples on same day. Health read off by default behind appleHealthEnabled. Weight sent in unit typed; failed save not queued offline. Row 41: no WHOOP file without Isa's terms. Strava logo kept in assets/brand/strava. bodyProgressInputs mapping (Deurenberg estimate, body type offsets, training volume 0 to 1 share) is my choice, needs confirming. Steps read only; 5 hour limit resets 4:40am Adelaide. Rows 37 and 38 moved to 3D project (BODY3D_PLAN.md, branch body3d): do not touch src/components/body, assets/body3d or body figure code. Row 39 is data only, no drawing. Settings cuisines use clay images. Row 42 Continue disabled until measurements are valid. HealthKit interface is read only, five read types (steps, activeEnergy, bodyMass, workouts, distanceWalkingRunning), no write type. Native read errors return empty data. getHealthProvider selects real provider only when appleHealthEnabled and module available. Settings switch asks permission before turning on; off calls resetRequested. Round 181: native bridge is a maintained library, not our own Swift module (my choice). NSHealthShareUsageDescription waits for the bridge.

## Gotchas
nvm use 22. Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. LUME_TEST_LIVE_AI unset. Render tests are *.render.test.tsx in src/__tests__/render/ (never under src/app/). src/lib/data/index.ts lists hooks.ts exports by name: add new hooks there. Keep prompts to 4 to 5 short numbered steps and one component.

## Loop log
Rounds 14 to 165: repeated 5 hour usage limits, a missing branch rule (round 80), over-sized prompts (rounds 128, 132). No stop.
Rounds 166 to 172: checkpoints and Row 11 steps 1 and 2.
Round 173: read-only cleanup of appleHealth.ts, tsc clean.
Round 175: Row 11 step 3a, provider module, tests pass.
Round 176: Row 11 step 3b, getHealthProvider selection, tests pass.
Round 177: Row 11 step 4, Settings Apple Health switch, tests pass.
Round 179: sign out clears Health requested status, tsc, tests and lint pass.
Round 180: Row 11 step 5 reported: no native module exists; no files changed; blocked on bridge choice. Re-scoped in round 181.
Round 181: Apple Health switch hidden until provider available (sent).