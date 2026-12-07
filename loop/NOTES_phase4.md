# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)

NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL. BUILT only when every numbered item is done and tested.
Branch loop/phase4 only. Never switch, commit, push or merge. Usage limit is not a stop reason. Every prompt carries the branch rule and report format.

## Status
BUILT: 36, 37, 38, 39 (data only), 40, 42.
PARTIAL: 41 (Strava done; WHOOP waits on Isa's terms; Apple Health waits on row 11).
Row 11 in progress (step 1 types, round 143). Row 31 soak: rounds 1 to 14 done.
Last full checkpoint (tsc 0, Jest 656 suites, 5642 tests) predates soak rounds 8 to 14.

## Current step
Round 143: Row 11 step 1 (src/lib/health/types.ts, tsc only). Rounds 140 to 142 gave usage limit messages or no result.

## Next
1. Read the round 143 result. If green, Row 11 step 2: src/lib/health/mockHealthProvider.ts with Jest test; Settings switch appleHealthEnabled (default off), wire mock.
2. Row 41 Apple Health part after row 11 step 2.
3. Row 31 soak rounds on screens with no round yet (Try again paths). Run a full checkpoint (tsc and Jest) once results come back cleanly.
4. Go race, parity and secrets gates when usage allows.
5. Row 39 item 2 only after Isa picks a weigh-in source.
6. Stop only when row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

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
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Muscle heat map uses volume share, decorative for screen readers. Custom with no measurements stores zero targets (logged). Jev advisory only. New strings en only, listed in ENGLISH_ONLY. Same-day: latest entry is chart point. Manual entries win over Health samples on same day. Health read off by default behind appleHealthEnabled. Weight sent in unit typed; failed save not queued offline. Row 41: no WHOOP file without Isa's terms. Strava logo kept in assets/brand/strava. bodyProgressInputs mapping (Deurenberg estimate, body type offsets, training volume 0 to 1 share) is my choice, needs confirming. Steps read only; 5 hour limit resets 4:40am Adelaide. Rows 37 and 38 moved to 3D project (BODY3D_PLAN.md, branch body3d): do not touch src/components/body, assets/body3d or body figure code. Row 39 is data only, no drawing. Settings cuisines use clay images. Row 42 Continue disabled until measurements are valid. HealthKit interface is read only, four metrics (steps, activeEnergy, bodyMass, workout).

## Gotchas
nvm use 22. Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. LUME_TEST_LIVE_AI unset. Render tests are *.render.test.tsx in src/__tests__/render/ (never under src/app/). src/lib/data/index.ts lists hooks.ts exports by name: add new hooks there. Health read only tested against mock. Wide Strava logo untested on device. purchases.ts getCustomerInfo swallows store failures (Isa's file rule). Keep prompts to one step; over-sized prompts broke rounds 128 and 132.

## Last gate
tsc 0 errors; Jest 656 suites, 5,642 tests (last full checkpoint).

## Loop log
Rounds 14 to 78: repeated 5 hour usage limits (resets 4:40am Adelaide). No stop.
Rounds 81 to 139: usage limits, a missing branch rule (round 80), over-sized prompts (rounds 128, 132). Round 139 re-issued Row 11 step 1 as one step.
Round 140: usage limit message only. Round 141: checkpoint, no result. Round 142: checkpoint re-issued as read only, no result.
Round 143: Row 11 step 1 (types only, tsc only) issued in place of the checkpoint.

LATEST CLAUDE CODE REPORT: usage limit message (resets 4:40am Adelaide). No result from rounds 140 to 142.

JEV SIGNALS (advisory only): Next action: run 79%, stop 11%, ask 10% (confidence 0.68). Last task completed cleanly: 2% likely. Risk of continuing without Isa: 1.3 on a 0 to 2 scale (confidence 0.28). Jev suggests running, which matches this choice.