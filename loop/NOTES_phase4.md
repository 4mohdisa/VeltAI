# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)

NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL. A row is BUILT only when every numbered item is done and tested.
Branch: loop/phase4 only. Never switch, push, merge or commit. Never edit this file.
Every prompt must say: work only on loop/phase4, never switch branches.
Wording: say built and tested, never verified. Usage limit is not a stop reason; re-issue the same step.

## Decisions from Isa (8 Dec)
- Rows 37 and 38 moved to the 3D project (BODY3D_PLAN.md, branch body3d). Do not touch src/components/body or body figure drawing code.
- Row 39 is DATA ONLY. No drawing.
- Weigh-ins = Log weight entry on Goals plus Apple Health.
- Loop downloads official brand files itself (row 41), only where terms allow.
- Settings cuisines use clay images.
- Row 42 Continue disabled until measurements are valid.

## Status
BUILT: 36, 37, 38, 40, 42, 39 (data only). PARTIAL: 41 (Strava done; WHOOP needs Isa's terms; Apple Health waits on row 11).
Row 31 soak: rounds 1 to 12 done. Round 13 (account.tsx) not yet confirmed.
Last full checkpoint (tsc 0 errors, Jest 656 suites, 5642 tests) predates soak rounds 8 to 13.

## Current step
Checkpoint re-issued an eleventh time as read only (tenth hit the 5-hour limit, resets 4:40am Adelaide). Full tsc and full Jest, no file changes. Result goes in the round report. If green, next is soak round 13 on account.tsx.

## Next
1. Record checkpoint result. If green: soak round 13 on account.tsx, then soak round 15 on src/app/profile/preferences.tsx notice and Try again tests.
2. Row 11: mock backed HealthKit interface and Settings switch (appleHealthEnabled) with tests; park device steps.
3. Park row 41 WHOOP as owner check. Set row 41 BUILT with 'owner check pending' once row 11 is done or Isa accepts a split.
4. Row 31 soak rounds on screens with no round yet, then check the exit rule.
5. Row 39 item 2: only after Isa picks a weigh-in source.
6. Run Go race, parity and secrets gates at the next full checkpoint.
7. Stop only after the row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

## Owner checks (OWNER_CHECKS_phase4.md)
- Row 23 device checks: figure looks, Retry touch area, goal scroll, activity, training-days, body type and muscle rows, VoiceOver, grey flame, Strava card width.
- Row 40: snowflake device check. Row 33: seeded recapture, legal review text, support address on 6.7 screen.
- Activity step: should it get a Continue button?
- figureLabel, figureLabelBack, settings.accountDetails.loadFailed need es and fr (post launch). Confirm and delete settings.accountDetails.savedOffline in en.json if unused.
- Gemini gemini-3.5-flash-lite live check; rotate LUME_TEST_GEMINI_API_KEY.
- Install Maestro; set E2E_EMAIL. Hosted migrations and web deploy to lume.fit.
- Row 41: Isa accepts WHOOP terms and downloads WHOOP logo files; Apple artwork licence once HealthKit enabled.
- Row 39: Isa chooses weigh-in source for the progress trend.
- Row 11 Apple Health: real HealthKit provider, Settings switch, purpose strings. Device steps: enable, grant Body Mass, add weight in Health, see it on Goals.
- Decide: Summary opens Today's plan; Meals today date source; goals.go:405 floor 1200 vs app 1500; Food tab and Nutrition with no measurements; Custom mode with no measurements; delete cuisines.ts emoji field and legal.privacy/legal.terms strings; both-blank measurements border; My Meals reachability.
- Decide: may purchases.ts getCustomerInfo report store failures instead of 'Not subscribed'?
- Confirm bodyProgressInputs mapping in src/lib/body/progress.ts.
- Apple Health mark: check Apple's terms; park if not allowed.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.

## Parked (polish, post launch)
Subscription reads the server record twice on open. Food tab pull to refresh blanks rows to skeletons. Duplicated followToday and selectedFoodDate. Per 100 g maths repeated in detailRescale.ts and recipeIngredient.ts. Local SLOTS and round1 in label-scan.tsx. Test warnings non-failing (act()). Prettier is not a gate. Sex-matched figures. Muscle focus header shows dash while loading. Logging a weight does not change profile weight or targets (by design). Log weight refetch flashes skeleton. Blank ft/in state has no black border. Body type cards could use BodyFigure decorative prop. Health body mass read tested only against mock provider. Strava Connect button and Powered by Strava label not wired. Streak test label numbering. Profile edit while profile read is loading or failed: empty name can be saved (UX only). Release builds show 'No plan yet' on Today's plan (owner decision). Loop soak record lags the repo.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Muscle focus heat map uses volume share, decorative for screen readers. Custom with no measurements stores zero targets (logged). Jev advisory only. New strings en only, listed in ENGLISH_ONLY. Same-day: latest entry per day is the chart point. Manual entries win over Health samples on the same day. Health read off by default behind Settings switch (appleHealthEnabled). Weight sent in unit typed; failed save not queued offline. Row 41: no WHOOP file without Isa's terms acceptance; Strava logo kept unchanged in assets/brand/strava. bodyProgressInputs mapping (Deurenberg estimate, body type offsets, training volume 0 to 1 share) is my choice, needs confirming. Usage limit is not a stop reason.

## Gotchas
nvm use 22. Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. LUME_TEST_LIVE_AI unset. Component render tests are *.render.test.tsx in src/__tests__/render/ (a file under src/app/ becomes a route). src/lib/data/index.ts lists hooks.ts exports by name: add new hooks there. BODY3D_PLAN.md, assets/body3d and src/components/body are not ours; do not touch. Prettier is not a gate. Not fixed: Health read only tested against the mock; wide Strava logo untested on device. Not fixed: purchases.ts getCustomerInfo swallows store failures (Isa's file rule).

## Last gate
tsc 0 errors; Jest 656 suites, 5,642 tests (last full checkpoint, before soak rounds 8 to 13). Checkpoint re-issued an eleventh time (read only); result in the round report.