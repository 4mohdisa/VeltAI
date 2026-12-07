# Lume Loop Notes: Phase 4 (reopened 7 Dec 2026)
NOT FINISHED until every row is BUILT or EXACT and the soak exit rule is met. Never stop while any row is DIFFERENT or PARTIAL.

## FIRST NOW
1. Round 12 (this round): checkpoint. tsc and full app Jest after the EmptyState.tsx change. Fix only failures caused by that change.
2. Round 13: read the report. If the checkpoint is green and PHASE4_ROWS.md has no PARTIAL or DIFFERENT row, stop with reason 'all rows BUILT or EXACT; soak rounds 1-11 done; checkpoint green'. If not green, fix within override 6 (one follow-up per flagged task).
3. Every prompt: loop/phase4 only. Never switch, push, merge or commit. Never edit loop/NOTES_phase4.md. One screen per prompt, max 8 numbered steps.

## Status
51 rows. Rows 39 and 41 BUILT (round 11, report received). Owner check pending: 20, 23, 26, 27, 32, 33, 39 (weigh-in source), 40 (snowflake device check), 41 (brand files).

## Round log
Rounds 1-7: rows 42, 34, 35. Rounds 8-17: row 36. Rounds 19-26: row 40. Round 27: row 37 BUILT. Rounds 28-30: row 38 BUILT. Rounds 31-36: row 39 time box. Round 32: checkpoint green.
Soak 1-9: Goals, measurements, goal scroll, activity scroll, training-days scroll, body-type scroll, muscles.tsx row label and large-text columns.
Round 10: checkpoint (tsc, full Jest): 0 errors, 648 suites, 5,554 tests passed.
Round 11: soak on streak.tsx (no-streak empty state uses FlameGlyph; EmptyState icon prop accepts a glyph; EMPTY_STATE_ICON_SIZE exported). Tally set to 50 of 50.
Round 12: checkpoint after the EmptyState change (in progress).

## Row 37 gaps (carry)
Not built: sex presets (male, female, neutral), body fat and muscle 0 to 1, debug preview route.

## Parked
Sex-matched figures on body type cards (needs sex presets).
Onboarding body type cards could pass BodyFigure decorative prop.
VoiceOver on figures and Retry touch area overlap: check on device in row 23.
Figure label strings (onboarding.bodyType.figureLabel, figureLabelBack) en only per override 1.
Row 39 item 2 'Your progress' figure: needs weigh-in source (owner decision).
Row 40 items (1) emoji and text glyph icons and (3) freeze snowflake: device check in row 23.
Muscle focus header shows 'Last 30 days · —' while loading and after a failed read.
Gym tab muscle card rows do not speak a volume.
Soak leftovers: act() warnings in other test files (not ours).
Both-blank measurements: feet box has no black border. Owner decision.
Device checks for scroll on goal, activity, training-days, body type, muscle rows: row 23.

## Problems from earlier rows (not fixed)
Food tab and Nutrition show 0 targets with no measurements. No Settings screen edits measurements.
Goals: Custom with no measurements stores zero targets; save failure message misleading (in OWNER_CHECKS).
Goals: 'Very active' at the 11-character limit in a four-way segment.
Activity labels and goals.plan English only in es and fr (allowed by override 1).
legal.privacy and legal.terms strings unused (row 35). Removing needs Isa's go-ahead.
cuisines.ts emoji field unused (row 36). Deleting needs Isa's go-ahead.
lume.fit not live, so legal links point to pages not yet live (owner check).
Comment at src/app/food/photo-capture.tsx:163 mentions tap X (check button matches).
Image trimming parked (no tool).

## NEXT (Isa, in this order)
1. URGENT: confirm gemini-3.5-flash-lite is live; run the live scan once; rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro; set E2E_EMAIL (row 23).
3. OWNER_CHECKS_phase4.md; hosted migrations first; deploy web/ to lume.fit.
4. Decide: Meals today date source (nutrition.tsx:73). Label scan ml stored as quantityG stays.
5. goals.go:405 floor 1200 when sex unknown vs app 1500.
6. Decide: Food tab and Nutrition with no measurements. Decide: Custom mode with no measurements.
7. Decide: delete cuisines.ts emoji field and legal.privacy and legal.terms strings.
8. Brand files for row 41 (Strava, WHOOP, Apple Health).
9. Choose weigh-in source for row 39 item 2 (weight log, HealthKit, or drop the morph).
10. Decide: both-blank measurements border (shared field change).

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens. Row 33: seeded recapture, tap tool approval, legal review text, support address on 6.7 screen. Row 41: brand files.

## Parked (polish, post launch)
followToday() then selectedFoodDate() repeats. Per 100 g maths in detailRescale.ts:14 and recipeIngredient.ts:24. Local SLOTS and round1 in label-scan.tsx:47,49. Read-again-on-day-change repeated in calendar.tsx:38, (tabs)/gym.tsx:118, (tabs)/index.tsx:95. Test duplicates in property files. Barcode first serving rounding (detail.tsx:271). Food tab pull to refresh blanks rows to skeletons. Test warnings non-failing. Prettier differences (Prettier is not a gate). Device checks for rows 36-40 wait for row 23.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Double tap guards on food sheet, SwipeableRow, usePushOnce. AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Saved foods and unsent saves kept after expiry or 401. No Idempotency-Key without Isa. Pin current rounding; never widen a limit to hide a bug. Mutation-check any test that passes first run. Blank measurements never produce targets (row 42). Legal links open lume.fit (row 35). Cuisine clay images on cuisine.tsx only. Row 37 BUILT (core works, gaps listed). Row 38 BUILT. Row 39 BUILT on time box (item 2 parked). Row 40 BUILT. Row 41 BUILT with owner check pending. Override 6: one follow-up per flagged task. Override 2: time box exceeded for 39 and 40, leftovers parked. Jev advisory only. Asking Isa is never used. New strings in en only (override 1). Measurements Continue stays enabled and explains what's missing inline (owner check open). Gates per round: tsc, eslint and changed tests; full suite at checkpoints. Row 31 soak: rounds 1-11 done; stop after the round 12 checkpoint if green and no row is PARTIAL or DIFFERENT. The CURRENT STATE 'start with row 42' header is stale (rows 42 to 39 are built).

## Gotchas
Run nvm use 22 first. Jest --ci, TZ Australia/Adelaide. Go and verify need LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable. Keep LUME_TEST_LIVE_AI unset. Use go test -count=1. Mutations with the Edit tool, back up first, confirm with cmp. Jest mocks every image to its own name. Simulator flows only in row 23 and the soak rows. Component render tests are *.render.test.tsx. react-native-svg host nodes repeat testIDs with numeric colours. Prettier is not a gate.