# Lume Loop Notes: Phase 4 (reopened 7 Dec 2026 by Isa)
NOT FINISHED. Never stop while any row in PHASE4_ROWS.md is DIFFERENT or PARTIAL.
The old handover (rounds 1639 to 1653, row 31 soak, 41 rows) is superseded. Ignore it.

## FIRST NOW (override 13 order)
1. Row 39 (BodyFigure back view, muscle highlights, per region paths): round 31, DIFFERENT to PARTIAL. Stronger model, row number named in prompt.
2. Row 40 item 3 (freeze snowflake): PARTIAL. Do after 39 or when a slot frees up.
3. Row 41 brand icons: parked, waiting on Isa's brand files (OWNER_CHECKS_phase4.md). Do not redraw logos.
4. After row 39 is BUILT: 10 soak rounds on changed screens, then stop. Row 31 soak runs then.
Every prompt: work only on loop/phase4, never switch, push, merge or commit. Never edit loop/NOTES_phase4.md. Max 5 numbered steps. One screen or component per prompt.

## Status
51 rows. BUILT: 34, 35, 36, 37 (silhouettes only), 38 (body type cards use BodyFigure), 40 core (streak flame), 42.
DIFFERENT: 41. PARTIAL: 39 (in progress), 40 (freeze snowflake, emoji and text glyphs), 31 (until after row 39).
Owner check pending: 20, 23, 26, 27, 32, 33, 41 (brand files).
Tally line under PHASE4_ROWS.md: recount in round 31 (row 39 step 5).

## Row 37 gaps (carry into 39)
Not built: sex presets (male, female, neutral), body fat and muscle 0 to 1, back view, muscle highlight map, separate path per region, debug preview route. Row 38 did not add sex (its spec did not ask). Row 39 adds back view, highlights and per region paths.

## Round log
Rounds 1 to 7: rows 42, 34, 35. Rounds 8 to 17: row 36 BUILT. Round 18: rejected. Rounds 19 to 25: row 40. Round 22: row 41 parked. Round 24: rejected (9 steps). Round 26: row 40 streak BUILT. Round 27: row 37 BUILT (silhouettes only). Round 28: row 38 prompt rejected (two components). Round 29: row 38 rewritten to one screen. Round 30: row 38 BUILT (body type cards draw BodyFigure; sex-matched figures parked; VoiceOver check for row 23). Round 31: row 39 prompt (one component, five steps).

## Parked from row 40
No-streak empty state on streak screen still uses SF Symbol flame.

## Parked from row 38
Sex-matched figures on body type cards (needs sex presets in BodyFigure, row 37 gap). Figure may be read separately by VoiceOver: BodyFigure may need a decorative flag (check on device, row 23).

## Problems from earlier rows (not fixed)
Food tab and Nutrition show 0 targets with no measurements. No Settings screen edits measurements.
Goals: 'Very active' at the 11-character limit in a four-way segment.
Activity control and Goal and Activity labels English only in es and fr (allowed by override 1).
legal.privacy and legal.terms strings unused (row 35). Removing needs Isa's go-ahead.
cuisines.ts emoji field unused (row 36). Deleting needs Isa's go-ahead.
lume.fit not live, so legal links point to pages not yet live (owner check).
comment at src/app/food/photo-capture.tsx:163 mentions tap X (check button matches).

## NEXT (Isa, in this order)
1. URGENT: confirm gemini-3.5-flash-lite is live; run the live scan once; rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro; set E2E_EMAIL (row 23).
3. OWNER_CHECKS_phase4.md; hosted migrations first; deploy web/ to lume.fit.
4. Decide: Meals today date source (nutrition.tsx:73). Label scan ml stored as quantityG stays (DECISIONS_LOG.md:17882).
5. goals.go:405 floor 1200 when sex unknown vs app 1500.
6. Decide: Food tab and Nutrition with no measurements (add a prompt, or leave at 0).
7. Decide: delete cuisines.ts emoji field and legal.privacy/legal.terms strings.
8. Brand files for row 41 (Strava, WHOOP, Apple Health).

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens. Row 33: seeded recapture, tap tool approval, legal review text, support address on 6.7 screen. Row 41: brand files.

## Parked (polish, post launch)
followToday() then selectedFoodDate() repeats. Per 100 g maths in detailRescale.ts:14 and recipeIngredient.ts:24. Local SLOTS and round1 in label-scan.tsx:47,49. Read-again-on-day-change repeated in calendar.tsx:38, (tabs)/gym.tsx:118, (tabs)/index.tsx:95. Test duplicates in property files. Barcode first serving rounding (detail.tsx:271). Food tab pull to refresh blanks rows to skeletons. Test warnings non-failing. Prettier differences in touched files. Trimming clay image edges (no tool). On device checks for rows 36, 37, 38, 40 wait for row 23.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Double tap guards on food sheet, SwipeableRow, usePushOnce. AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Saved foods and unsent saves kept after expiry or 401. No Idempotency-Key without Isa. Pin current rounding; never widen a limit to hide a bug. Mutation-check any test that passes first run. Blank measurements never produce targets (row 42). Legal links open lume.fit (row 35). Cuisine clay images on cuisine.tsx only. Row 37 stays BUILT (core works, gaps listed above). Prompts: max 5 steps, one screen or component. Override 6: one follow-up per flagged task. Jev advisory only. Asking Isa is never used. New strings in en only (override 1).

## Gotchas
Run nvm use 22 first. Jest --ci, TZ Australia/Adelaide. Go and verify need LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable. Keep LUME_TEST_LIVE_AI unset. Use go test -count=1. Mutations with the Edit tool, back up first, confirm with cmp. Simulator flows only in row 23 and the soak rows.