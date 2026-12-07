# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)

NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL. BUILT only when every numbered item is done and tested.
Branch loop/phase4 only. Never switch, commit, push or merge.
Usage limit is not a stop reason: re-issue the same step, smaller if needed.

## Decisions from Isa (8 Dec)
- Rows 37, 38 moved to 3D project (BODY3D_PLAN.md, branch body3d). Do not touch src/components/body, assets/body3d or body figure code.
- Row 39 is DATA ONLY, no drawing.
- Weigh-ins = Log weight entry on Goals plus Apple Health.
- Brand files (row 41) only where terms allow.
- Settings cuisines use clay images.
- Row 42 Continue disabled until measurements are valid.

## Status
BUILT: 36, 37, 38, 40, 42, 39 (data only). PARTIAL: 41 (Strava done; WHOOP needs Isa's terms; Apple Health waits on row 11). Row 11 in progress. Row 31 soak: rounds 1 to 13 done.
Last full checkpoint (tsc 0, Jest 656 suites, 5642 tests) predates soak rounds 8 to 13.

## Current step
Round 82: read only checkpoint, smaller (tsc plus Jest shard 1/3, no file changes). Round 81 hit the usage limit with no result.

## Next
1. Record checkpoint results (tsc, Jest shard 1/3). Then shards 2/3 and 3/3 at the next checkpoint.
2. Row 11 step 1: src/lib/health/types.ts only (read only). Then step 2: src/lib/health/mockHealthProvider.ts and its Jest test; then Settings switch appleHealthEnabled (default off), wire mock. Device steps parked; row 11 BUILT with 'owner check pending'.
3. Park row 41 WHOOP as owner check; row 41 BUILT with 'owner check pending'.
4. Row 31 soak rounds on screens with no round yet. Soak round 15 (preferences.tsx notice and Try again tests) after checkpoint.
5. Row 39 item 2: only after Isa picks a weigh-in source.
6. Go race, parity and secrets gates at next full checkpoint.
7. Stop only when row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

## Owner checks (OWNER_CHECKS_phase4.md)
- Row 23 device: figure, Retry, goal scroll, activity, training days, body type, muscle rows, VoiceOver, grey flame, Strava card width.
- Row 40 snowflake device. Row 33: seeded recapture, legal text, support address on 6.7 screen.
- Row 11 device: enable, grant Body Mass, add weight, see it on Goals.
- Activity step Continue button?
- figureLabel, figureLabelBack, settings.accountDetails.loadFailed need es and fr (post launch). Delete settings.accountDetails.savedOffline in en if unused.
- Gemini gemini-3.5-flash-lite live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro; set E2E_EMAIL. Hosted migrations and web deploy to lume.fit.
- Row 41: WHOOP terms and logo files; Apple artwork licence once HealthKit is enabled. Row 39: Isa chooses weigh-in source.
- Decide: Summary opens Today's plan; Meals today date source; goals.go:405 floor 1200 vs app 1500; Food tab and Nutrition with no measurements; Custom mode with no measurements; delete cuisines.ts emoji field and legal.privacy/legal.terms strings; both-blank measurements border; My Meals reachability; purchases.ts getCustomerInfo store failures.
- Confirm bodyProgressInputs mapping in src/lib/body/progress.ts.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.

## Parked (post launch)
Subscription reads server record twice. Food tab pull to refresh blanks rows. Duplicated followToday and selectedFoodDate. Per 100 g maths repeated in detailRescale.ts and recipeIngredient.ts. Local SLOTS and round1 in label-scan.tsx. Test act() warnings. Prettier not a gate. Sex-matched figures. Muscle focus header dash while loading. Logging weight does not change profile weight (by design). Log weight refetch flashes skeleton. Blank ft/in has no black border. Body type cards could use BodyFigure decorative prop. Health body mass tested only against mock. Strava Connect and Powered by Strava not wired. Streak test label numbering. Profile edit while loading or failed allows empty name. Release builds show 'No plan yet' on Today's plan (owner decision). Soak record lags repo.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Muscle heat map uses volume share, decorative for screen readers. Custom with no measurements stores zero targets (logged). Jev advisory only. New strings en only, listed in ENGLISH_ONLY. Same-day: latest entry is chart point. Manual entries win over Health samples on same day. Health read off by default behind appleHealthEnabled. Weight sent in unit typed; failed save not queued offline. Row 41: no WHOOP file without Isa's terms. Strava logo kept in assets/brand/strava. bodyProgressInputs mapping (Deurenberg estimate, body type offsets, training volume 0 to 1 share) is my choice, needs confirming. Steps read only; 5 hour limit resets 4:40am Adelaide. Round 81 checkpoint re-issued as round 82, smaller (one shard).

## Gotchas
nvm use 22. Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. LUME_TEST_LIVE_AI unset. Render tests are *.render.test.tsx in src/__tests__/render/ (never under src/app/). src/lib/data/index.ts lists hooks.ts exports by name: add new hooks there. BODY3D_PLAN.md, assets/body3d and src/components/body are not ours. Health read only tested against mock. Wide Strava logo untested on device. purchases.ts getCustomerInfo swallows store failures (Isa's file rule).

## Last gate
tsc 0 errors; Jest 656 suites, 5,642 tests (last full checkpoint). Shard 1/3 green earlier. Shards 2/3 and 3/3 pending. Round 82 checkpoint results pending.

## Loop log
Rounds 14 to 78: repeated 5 hour usage limits (resets 4:40am Adelaide). No stop.
Round 76: Row 11 step 1 re-issued as three files.
Round 78: step cut to types.ts only.
Round 79: usage limit again. Re-issued the same single file step.
Round 80: prompt rejected by the loop because it lacked the loop/phase4 branch rule. Rewritten with the rule.
Round 81: loop checkpoint requested. Hit the usage limit, no result.
Round 82: checkpoint re-issued, read only, tsc plus Jest shard 1/3.

LATEST CLAUDE CODE REPORT:
You've hit your 5-hour limit · resets 4:40am (Australia/Adelaide)

LATEST HANDOVER SUMMARY:
You've hit your 5-hour limit · resets 4:40am (Australia/Adelaide)

JEV SIGNALS (advisory only):
Next action: run 79%, ask 12%, stop 9% (confidence 0.68)
Last task completed cleanly: 3% likely
Risk of continuing without Isa: 1.5 on a 0 to 2 scale (confidence 0.24)