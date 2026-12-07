# Lume Loop Notes: Phase 4 (reopened 7 Dec 2026)
NOT FINISHED until the row 31 soak exit rule is met. Never stop while any row is DIFFERENT or PARTIAL.

## FIRST NOW
1. Row 31 soak: 10 rounds on changed screens (rows 34 to 42), one screen per round. Done: 1 to 8 (Goals; measurements x3; goal scroll; activity scroll; training-days scroll; body-type). Round 9 running: src/app/gym/muscles.tsx. Round 10: next remaining changed screen. Stop after round 10, then stop per brief.
2. Every prompt: loop/phase4 only. Never switch, push, merge or commit. Never edit loop/NOTES_phase4.md. One screen per prompt, max 8 numbered steps.
3. Verify statuses of rows 39 and 41 in PHASE4_ROWS.md before any stop (notes and handover disagree).

## Status
51 rows. BUILT 50 per notes (39 closed on time box; 41 BUILT with owner check pending). PARTIAL 1 (31, soak only). DIFFERENT 0 per notes. Handover says 39 PARTIAL and 41 DIFFERENT: conflict, check the file.
Owner check pending: 20, 23, 26, 27, 32, 33, 39 (weigh-in source), 40 (snowflake device check), 41 (brand files).

## Round log
Rounds 1-7: rows 42, 34, 35. Rounds 8-17: row 36. Rounds 19-26: row 40. Round 27: row 37 BUILT. Rounds 28-30: row 38 BUILT. Rounds 31-36: row 39 closed on time box. Round 32: checkpoint green.
Soak 1: Goals. Soak 2: measurements (cm to ft/in rounding, Retry 44 pt touch area). Soak 3: strict weight and cm parsing; stored cm height reopens in ft/in. Soak 4: both-blank measurements shows one message. Soak 5: goal scrolls. Soak 6: activity scrolls. Soak 7: training-days scrolls (new render test). Soak 8: body-type scrolls (one test; stale summaryVisual error snapshot updated for soak 2 hitSlop).

## Row 37 gaps (carry)
Not built: sex presets (male, female, neutral), body fat and muscle 0 to 1, debug preview route.

## Parked
No-streak empty state on streak screen still uses SF Symbol flame.
Sex-matched figures on body type cards (needs sex presets).
Onboarding body type cards could pass BodyFigure decorative prop (each card already reads its label).
VoiceOver on figures and Retry touch area overlap: check on device in row 23.
Figure label strings (onboarding.bodyType.figureLabel, figureLabelBack) en only per override 1.
Row 39 item 2 'Your progress' figure: needs weigh-in source (owner decision).
Row 40 items (1) emoji and text glyph icons and (3) freeze snowflake: parked, device check in row 23.
Soak leftovers: act() warnings in other test files (not ours).
Both-blank measurements: feet box has no black border. Owner decision.
Device checks for scroll on goal, activity, training-days, body type: row 23.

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
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Double tap guards on food sheet, SwipeableRow, usePushOnce. AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Saved foods and unsent saves kept after expiry or 401. No Idempotency-Key without Isa. Pin current rounding; never widen a limit to hide a bug. Mutation-check any test that passes first run. Blank measurements never produce targets (row 42). Legal links open lume.fit (row 35). Cuisine clay images on cuisine.tsx only. Row 37 stays BUILT (core works, gaps listed). Row 39 BUILT on time box (item 2 parked). Row 41 BUILT with owner check pending. Override 6: one follow-up per flagged task. Override 2: time box exceeded for 39 and 40, leftovers parked. Jev advisory only. Asking Isa is never used. New strings in en only (override 1). Measurements Continue stays enabled and explains what's missing inline (owner check open). Gates per round: tsc, eslint and changed tests; full suite at checkpoints. Row 31 soak stops after round 10, then the loop stops per brief.

## Gotchas
Run nvm use 22 first. Jest --ci, TZ Australia/Adelaide. Go and verify need LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable. Keep LUME_TEST_LIVE_AI unset. Use go test -count=1. Mutations with the Edit tool, back up first, confirm with cmp. Jest mocks every image to its own name. Simulator flows only in row 23 and the soak rows. Component render tests are *.render.test.tsx. react-native-svg host nodes repeat testIDs with numeric colours. Prettier is not a gate.