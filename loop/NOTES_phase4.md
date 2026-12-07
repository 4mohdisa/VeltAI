# Lume Loop Notes: Phase 4 (reopened 7 Dec 2026 by Isa)
NOT FINISHED. Never stop while any row in PHASE4_ROWS.md is DIFFERENT or PARTIAL.
The old handover (rounds 1639 to 1653, row 31 soak, 41 rows) is superseded. Ignore it.

## FIRST NOW (override 13 order)
1. Row 40 item (3): freeze snowflake (round 23, in progress). Then row 40 item (1) emoji and text glyphs.
2. Row 41: brand icons, DIFFERENT, parked. Waiting on Isa for official Strava, WHOOP and Apple Health files (OWNER_CHECKS_phase4.md). Do not redraw logos.
3. Rows 37 (BodyFigure), 38, 39: stronger model, name the row number in the prompt.
4. After row 39 is BUILT: 10 soak rounds on changed screens, then stop. Row 31 soak runs then.
Every prompt: work only on loop/phase4, never switch, push, merge or commit. Never edit loop/NOTES_phase4.md.

## Status
51 rows. 45 BUILT, 4 DIFFERENT (37, 38, 39, 41). Row 40 BUILT with leftovers parked (round 21) but items (1) and (3) reopened by Isa's override, so treat 40 as PARTIAL until both are done. Row 31 PARTIAL until after row 39.
Owner check pending: 20, 23, 26, 27, 32, 33, 41 (brand files).

## Round log
Rounds 1 to 7: rows 42, 34, 35. Rounds 8 to 17: row 36 (BUILT). Round 18: prompt rejected by validator. Round 19: row 40 streak flame. Round 20: row 40 follow-up, flagged again. Round 21: row 40 parked; row 41 started. Round 22: prompt rejected (more than one component). Round 22 retry: row 41 item (1) parked, brand files missing, owner check added. Round 23: row 40 item (3) freeze snowflake.

## Parked from row 40
Emoji and text glyph icons (item 1). No-streak empty state on streak screen still uses SF Symbol flame.

## Problems from earlier rows (not fixed)
Food tab and Nutrition show 0 targets with no measurements. No Settings screen edits measurements.
Goals: 'Very active' at the 11-character limit in a four-way segment.
Activity control and Goal and Activity labels English only in es and fr (allowed by override 1).
legal.privacy and legal.terms strings unused (row 35). Removing needs Isa's go-ahead.
cuisines.ts emoji field unused (row 36). Deleting needs Isa's go-ahead.
lume.fit not live, so legal links point to pages not yet live (owner check).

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
followToday() then selectedFoodDate() repeats (quick-add, label-scan, SavedMealsList, RecipesList). Per 100 g maths in detailRescale.ts:14 and recipeIngredient.ts:24. Local SLOTS and round1 in label-scan.tsx:47,49. Read-again-on-day-change repeated in calendar.tsx:38, (tabs)/gym.tsx:118, (tabs)/index.tsx:95. Test duplicates in property files and labelScan.numbers.render.test.tsx. Barcode first serving rounding (detail.tsx:271). Food tab pull to refresh blanks rows to skeletons. Test warnings non-failing. Prettier differences in touched files (not a gate). Trimming clay image edges (no tool).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Double tap guards on food sheet, SwipeableRow, usePushOnce. AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Saved foods and unsent saves kept after expiry or 401. No Idempotency-Key without Isa. Pin current rounding; never widen a limit to hide a bug. Mutation-check any test that passes first run. Blank measurements never produce targets (row 42). Legal links open lume.fit (row 35). Row 36 closed round 17. Cuisine clay images on cuisine.tsx only. Prompts: one component per prompt (validator rule). Override 6: one follow-up per flagged task. Round 23: row 40 item 3 chosen over ask or stop (rows still DIFFERENT or PARTIAL). Jev advisory only.

## Gotchas
Run nvm use 22 first. Jest --ci, TZ Australia/Adelaide. Go and verify need LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable. Keep LUME_TEST_LIVE_AI unset. Use go test -count=1. Mutations with the Edit tool, back up first, confirm with cmp. New strings in en only (override 1). Simulator flows only in row 23 and the soak rows.