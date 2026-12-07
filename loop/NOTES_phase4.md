# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)

NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL.
Rule: a row is BUILT only when every numbered item is done and tested.
Branch: loop/phase4 only. Never switch, push, merge or commit. Never edit this file.
Wording: say built and tested, never verified (Isa verifies).

## Decisions from Isa (8 Dec)
- Rows 37 and 38 moved to 3D project (BODY3D_PLAN.md, branch body3d). Never touch src/components/body or body figure drawing code.
- Row 39 is DATA ONLY. No drawing.
- Weigh-ins = Log weight entry on Goals plus Apple Health.
- Loop downloads official brand files itself (row 41), only where terms allow.
- Settings cuisines use clay images.
- Row 42 Continue disabled until measurements are valid.

## Status
BUILT: 36, 37, 38, 40, 42. PARTIAL: 39 (item 1 done, item 2 blocked on Isa's weigh-in source), 41 (Strava done; WHOOP needs Isa's terms; Apple Health waits on row 11). PHASE4_ROWS.md still says DIFFERENT for 41: treat as open.
Row 31 soak: rounds 1 to 11 done (1 to 5 earlier; 6 activity scroll; 7 training-days scroll; 8 body-type targets and scroll; 9 streak empty and error states; 10 Today's plan tests; 11 My Meals, tests only).
Last checkpoint (tsc 0 errors, Jest 656 suites, 5642 tests) was green before the soak rounds.

## Current step
Row 31 soak round 12: src/app/profile/subscription.tsx. Tests in src/__tests__/render/subscription.render.test.tsx. Reason: the earlier scan found a read with no failure notice or Retry. Jev ranked another task first; this pick stays because it is the recorded step and needs no Isa input.

## Next
1. Row 31 soak rounds 13 onward on screens with no round yet. Then check the exit rule.
2. Row 39 item 2: only after Isa picks a weigh-in source.
3. Row 41: revisit after row 23 device look and after row 11 HealthKit status is confirmed; WHOOP needs Isa's terms.
4. Stop only after row 31 exit rule is met and no row is DIFFERENT or PARTIAL.
5. Spotted: My Meals is reachable only from the recipe screen fallback. Owner decision; do not change the flow in soak.

## Owner checks (OWNER_CHECKS_phase4.md)
- Row 23 device checks: figure looks, Retry touch area, goal scroll, activity, training-days, body type and muscle rows, VoiceOver, grey flame on no-streak state, Strava card width.
- Row 40: snowflake device check. Row 33: seeded recapture, legal review text, support address on 6.7 screen.
- Activity step: should it get a Continue button? (screen advances on tap now).
- figureLabel and figureLabelBack need es and fr (post launch).
- Gemini gemini-3.5-flash-lite live check; rotate LUME_TEST_GEMINI_API_KEY.
- Install Maestro; set E2E_EMAIL.
- Hosted migrations and web deploy to lume.fit.
- Row 41: Isa accepts WHOOP terms and downloads WHOOP logo files; Apple artwork licence once HealthKit-enabled.
- Row 39: Isa chooses weigh-in source for the progress trend.
- Decide: Summary opens Today's plan (shows 'No plan yet' in release until plans are generated); Meals today date source (nutrition.tsx:73); goals.go:405 floor 1200 when sex unknown vs app 1500; Food tab and Nutrition with no measurements; Custom mode with no measurements; delete cuisines.ts emoji field and legal.privacy and legal.terms strings; both-blank measurements border; My Meals reachability.
- Row 11 Apple Health: real HealthKit provider, Settings switch, purpose strings. Device steps: enable, grant Body Mass, add weight in Health, see it on Goals.
- Confirm bodyProgressInputs mapping in src/lib/body/progress.ts.
- Apple Health mark: check Apple's terms; park if not allowed.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.

## Parked (polish, post launch)
Food tab pull to refresh blanks rows to skeletons. Duplicated followToday and selectedFoodDate. Per 100 g maths repeated in detailRescale.ts and recipeIngredient.ts. Local SLOTS and round1 in label-scan.tsx. Test warnings non-failing (act()). Prettier is not a gate. Sex-matched figures. Muscle focus header shows dash while loading. Logging a weight does not change profile weight or targets (by design). Log weight refetch flashes skeleton. Blank ft/in state has no black border. Body type cards could use BodyFigure decorative prop. Nothing in the app calls bodyProgressInputs yet. Health body mass read only tested against mock provider. Strava Connect button and Powered by Strava label on imported sessions not wired. Streak test label says 'Soak round 11' but round 9 was recorded (numbering only). src/app/gym/muscles.tsx has a soak-labelled test although it was not a soak round: check numbering.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Muscle focus heat map uses volume share, decorative for screen readers. Custom with no measurements stores zero targets (logged). Jev advisory only. New strings en only, listed in ENGLISH_ONLY. Same-day: latest entry per day is the chart point. Manual entries win over Health samples on the same day. Health read off by default behind the Settings switch. Prompts carry at most 5 numbered steps. Row 39 item 1: weightEnds and bodyProgressInputs in src/lib/body/progress.ts, mapping to be confirmed by Isa. Row 41: no WHOOP file without Isa's terms acceptance; Strava logo kept unchanged in assets/brand/strava. Round 6 activity: no Continue button added, logged for Isa. Round 8: scroll already built, counted done. Round 9: no edits. Round 10: plan.tsx needed no change, two tests added. Round 11: My Meals needed no change, six tests added. Summary-to-plan flow logged as owner decision, not changed in soak.

## Gotchas
nvm use 22. Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. LUME_TEST_LIVE_AI unset. Component render tests are *.render.test.tsx (a file under src/app/ would be treated as a route). react-native-svg host nodes repeat testIDs with numeric colours. BODY3D_PLAN.md and assets/body3d are untracked; do not touch. SVG loaded via expo-image is untested in a real build. Prettier is not a gate.

## Last gate
tsc 0 errors; Jest 656 suites, 5,642 tests (green at checkpoint). Round 11 added 6 tests.