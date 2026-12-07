# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)

NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL. BUILT only when every numbered item is done and tested.
Branch loop/phase4 only. Never switch, commit, push or merge. Usage limit is not a stop reason.
Every prompt must say: work only on loop/phase4; never switch, commit, push or merge. Missing this rejects the prompt.

## Status
BUILT: 36, 37, 38, 39 (data only), 40, 42.
PARTIAL: 41 (Strava done; WHOOP waits on Isa's terms; Apple Health waits on row 11).
Row 11 in progress: step 1 (types and interface) not confirmed. Round 169 sends step 2.
Row 31 soak: rounds 1 to 14 done. Last full checkpoint (tsc 0, Jest 656 suites, 5642 tests) predates soak rounds 8 to 14.

## Next
1. Round 169 (sent): branch check, src/lib/health, Row 11 step 2 (mock provider, Jest test, appleHealthEnabled switch default off). Round 168 result not received.
2. Checkpoint (tsc, full Jest) on the next round that has no usage limit.
3. Row 41 Apple Health part after row 11 step 2.
4. Row 31 soak rounds on screens with no round yet (Try again paths).
5. Full Go race gate on a checkpoint round, when usage allows.
6. Row 39 item 2 only after Isa picks a weigh-in source.
7. Stop only when the row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

## Owner checks (OWNER_CHECKS_phase4.md)
- Row 23 device: figure, Retry, goal scroll, activity, training days, body type, muscle rows, VoiceOver, grey flame, Strava card width.
- Row 40 snowflake device. Row 33: seeded recapture, legal text, support address on 6.7 screen.
- Row 11 device: enable, grant Body Mass, add weight, see it on Goals.
- Activity step Continue button.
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
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Muscle heat map uses volume share, decorative for screen readers. Custom with no measurements stores zero targets (logged). Jev advisory only. Usage limit is not a stop reason. New strings en only, listed in ENGLISH_ONLY. Same-day: latest entry is chart point. Manual entries win over Health samples on same day. Health read off by default behind appleHealthEnabled. Weight sent in unit typed; failed save not queued offline. Row 41: no WHOOP file without Isa's terms. Strava logo kept in assets/brand/strava. bodyProgressInputs mapping (Deurenberg estimate, body type offsets, training volume 0 to 1 share) is my choice, needs confirming. Steps read only; 5 hour limit resets 4:40am Adelaide. Rows 37 and 38 moved to 3D project (BODY3D_PLAN.md, branch body3d): do not touch src/components/body, assets/body3d or body figure code. Row 39 is data only, no drawing. Settings cuisines use clay images. Row 42 Continue disabled until measurements are valid. HealthKit interface is read only, four metrics (steps, activeEnergy, bodyMass, workout). Rounds 166 and 167 read only checkpoints: runs kept over Jev stop. Round 169: run kept over Jev stop (28%), usage limit is not a stop reason.

## Gotchas
nvm use 22. Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. LUME_TEST_LIVE_AI unset. Render tests are *.render.test.tsx in src/__tests__/render/ (never under src/app/). src/lib/data/index.ts lists hooks.ts exports by name: add new hooks there. Keep prompts to 4 to 5 short numbered steps; over-sized prompts broke earlier rounds.

## Loop log
Rounds 14 to 165: repeated 5 hour usage limits, a missing branch rule (round 80), over-sized prompts (rounds 128, 132). No stop.
Round 165: read only checkpoint. Usage limit, no file changes.
Round 166: read only checkpoint sent. Result not received.
Round 167: read only checkpoint sent again. Result not received.
Round 168: Row 11 step 2 sent with branch check. Result not received (usage limit).
Round 169: Row 11 step 2 re-sent with branch check (5 steps).

LATEST CLAUDE CODE REPORT: 5 hour usage limit (resets 4:40am Australia/Adelaide). No file changes reported.
JEV SIGNALS (advisory): Next action run 75 percent, ask 14 percent, stop 11 percent (confidence 0.62). Last task clean 2 percent. Risk of continuing 1.3 of 2 (confidence 0.22). Run kept: prompt is small, stop rules not met, usage limit is not a stop reason.