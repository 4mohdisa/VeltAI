# Lume Loop Notes: Phase 4 (reopened 7 Dec 2026 by Isa)
NOT FINISHED. Never stop while any row in PHASE4_ROWS.md is DIFFERENT or PARTIAL.

## FIRST NOW (override 13 order)
1. Row 36: closing in round 17 (size test, emoji check, mark BUILT). Verify the report before moving on.
2. Row 40: in app vector icons and flame. Read its line in PHASE4_ROWS.md. Max 5 steps, one screen or component each.
3. Row 41: brand icons.
4. Row 37 (BodyFigure), 38, 39: stronger model, name the row number in the prompt.
5. After row 39 is BUILT: 10 soak rounds on changed screens, then stop.
Every prompt says: work only on loop/phase4, never switch, push, merge or commit.

## Status
51 rows. Before row 36 closes: 44 BUILT, 6 DIFFERENT (36, 40, 41, 37, 38, 39). Row 36 becomes BUILT on the round 17 report.
Row 42 built: blank measurements give no targets. Isa to confirm in OWNER_CHECKS_phase4.md.
Row 34 built: Goals declutter, 13 pt segments. Isa to confirm size and es/fr text.
Row 35 built: legal links open lume.fit. Deploy web/ to lume.fit before submission (OWNER_CHECKS).
Owner check pending: 20, 23, 26, 27, 32, 33.

## Row 36 state
Done: 20 clay PNGs in assets/onboarding/ (@2x, @3x). OptionCard image prop with a render test. goal, activity, training-days, cuisine done. Cuisine tiles show clay images, no emoji on that screen.
Round 17: size test under 1.5 MB added (about 832 KB now).
Parked: trimming transparent edges (no tool).
Owner decision: clay images in Settings > Preferences? Shared cuisines.ts emoji field stays until Isa answers.

## Round log
Rounds 1 to 7: rows 42, 34, 35 built. Rounds 8 to 9: row 36 rewritten to one component per round. Rounds 10 to 15: row 36 steps. Round 16: checkpoint, gates green (tsc 0, full app Jest 642 suites, 5,474 tests). Round 17: close row 36.

## Problems from earlier rows (not fixed)
Food tab and Nutrition show 0 targets with no measurements. No Settings screen edits measurements.
Goals: 'Very active' at the 11-character limit in a four-way segment. Activity control and Goal and Activity labels English only in es and fr.
legal.privacy and legal.terms strings unused; removing needs Isa's go-ahead.

## NEXT (Isa, in this order)
1. URGENT: confirm gemini-3.5-flash-lite is live; run the live scan once; rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro; set E2E_EMAIL (row 23).
3. OWNER_CHECKS_phase4.md; hosted migrations first; deploy web/ to lume.fit.
4. Decide: Meals today date source (nutrition.tsx:73). Label scan ml stored as quantityG stays (DECISIONS_LOG.md:17882).
5. goals.go:405 floor 1200 when sex unknown vs app 1500.
6. Decide: Food tab and Nutrition with no measurements (add a prompt, or leave at 0).
7. Decide: clay images and emoji in Settings > Preferences (row 36, shared cuisines.ts).

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens. Row 33: seeded recapture, tap tool approval, legal review text, support address on 6.7 screen.

## Parked (polish, post launch)
followToday() then selectedFoodDate() repeats (quick-add, label-scan, SavedMealsList, RecipesList). Per 100 g maths in detailRescale.ts:14 and recipeIngredient.ts:24. Local SLOTS and round1 in label-scan.tsx:47,49. Read-again-on-day-change repeated in calendar.tsx:38, (tabs)/gym.tsx:118, (tabs)/index.tsx:95. Test duplicates in property files. Barcode first serving rounding (detail.tsx:271). Food tab pull to refresh blanks rows to skeletons. Test warnings non-failing. Prettier differences in touched files (not a gate). Trimming clay image edges (no tool).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Double tap guards on food sheet, SwipeableRow, usePushOnce. AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Saved foods and unsent saves kept after expiry or 401. No Idempotency-Key without Isa. Pin current rounding; never widen a limit to hide a bug. Mutation-check any test that passes first run. Blank measurements never produce targets (row 42). Legal links open lume.fit (row 35). Row 36 one component per round; closed round 17 past time box. Cuisine clay images on cuisine.tsx only; Settings emoji kept until Isa decides. Jev advisory only.

## Gotchas
Run nvm use 22 first. Jest --ci, TZ Australia/Adelaide. Go and verify need LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable. Keep LUME_TEST_LIVE_AI unset. Use go test -count=1. Mutations with the Edit tool, back up first, confirm with cmp. loop/NOTES_phase4.md changes outside our edits: never edit it. Work only on loop/phase4. New strings in en only (override 1). Simulator flows only in row 23 and the soak rows.