# Lume Loop Notes: Phase 4 (reopened 7 Dec 2026 by Isa)
NOT FINISHED. Isa added 9 new rows (34 to 42) on 7 Dec. They are DIFFERENT. Do not stop until every row in PHASE4_ROWS.md is BUILT or EXACT.

## FIRST NOW: rows 34 to 42 (Isa, 7 Dec 2026)
Order: 42, 34, 35, 36, 40, 41, 37, 38, 39. Row 42 = 0 g protein fix, Isa chose require measurements first. See brief override 13 and PHASE4_ROWS.md. Onboarding graphics URLs are in assets/onboarding/MANIFEST.json. Rows 37 to 39 run on a stronger model automatically when the prompt names the row number.

## Status
50 rows: 41 BUILT, 9 DIFFERENT (rows 34 to 42, new on 7 Dec). Earlier soak (rounds 1644 to 1655) met its exit rule for rows 1 to 33 only. Owner check pending: 20, 23, 26, 27, 32, 33.

## Row 31 soak
Clean rounds 1644 to 1653. Round 1655: npm run verify exit 0 on Node 22. Row 31 BUILT.

## NEXT (Isa, in this order)
1. URGENT: Gemini scan model. Confirm the switch to gemini-3.5-flash-lite is live (2.5 flash shut 1 Dec); run the live scan once; rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro; set E2E_EMAIL (row 23).
3. Work through OWNER_CHECKS_phase4.md; hosted migrations first.
4. Decide: Meals today date source (nutrition.tsx:73). Label scan ml stored as quantityG stays as decided (DECISIONS_LOG.md:17882).
5. goals.go:405 floor 1200 when sex unknown vs app 1500.
6. Rounding: label scan kcal; serving drift; chip vs barcode at .x5 edges.
7. Product: no undo after Food tab delete or edit; barcode 'Photograph label' passes time-of-day slot; saved foods 4xx shows no message; win back Back goes to Home; exercise progress labels all kg.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, blank macro as 0 g, non-ASCII digits, minus sign, unknown units, 0 g save, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens. Row 33: seeded recapture (Clerk dev key or local auth bypass), tap tool approval, legal review text, support address on 6.7 screen.

## Parked (polish, post launch)
followToday() then selectedFoodDate() repeats (quick-add, label-scan, SavedMealsList, RecipesList). Per 100 g maths repeated in detailRescale.ts:14 and recipeIngredient.ts:24. Local SLOTS and round1 in label-scan.tsx:47,49. Read-again-on-day-change repeated in calendar.tsx:38, (tabs)/gym.tsx:118, (tabs)/index.tsx:95. Test duplicates in property files and labelScan.numbers.render. Barcode first serving rounding (detail.tsx:271). Food tab pull to refresh blanks rows to skeletons. roundFigure rounds 0.04 g to 0. Data: mixed-unit muscle totals, heaviest set reps, plan UTC fallback, best set window, withCalorieFloor decimal. Test warnings non-failing.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Double tap guards on food sheet, SwipeableRow, usePushOnce. AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Saved foods and unsent saves kept after expiry or 401. Whole-number mode: comma is thousands. No Idempotency-Key without Isa. Pin current rounding; never widen a limit to hide a bug. Mutation-check any test that passes first run. Jev advisory only.

## Gotchas
Run nvm use 22 first (node -v must be v22.23.5). Jest --ci, TZ Australia/Adelaide. Go and verify need LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable. Keep LUME_TEST_LIVE_AI unset. loop/NOTES_phase4.md changes outside our edits: never edit it.