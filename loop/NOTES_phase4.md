# Lume Loop Notes: Phase 4 (reopened 7 Dec 2026 by Isa)
NOT FINISHED. Rows 36, 40, 41, 37, 38, 39 are DIFFERENT. Never stop while any row in PHASE4_ROWS.md is DIFFERENT or PARTIAL.

## FIRST NOW: rows 36 to 41 (Isa, 7 Dec 2026)
Order: 36, 40, 41, 37, 38, 39. Rows 37 to 39 run on a stronger model when the prompt names the row number. After row 39 is BUILT, run 10 soak rounds on the changed screens, then stop.
Onboarding graphics URLs: assets/onboarding/MANIFEST.json.
Validator: prompts max 5 numbered steps, ONE screen or component each. Every prompt must say: work only on loop/phase4, never switch, push, merge or commit.

## Status
51 rows: 44 BUILT, 6 DIFFERENT (rows 36, 40, 41, 37, 38, 39).
Row 42 built: blank measurements give no targets. Continue stays enabled on measurements (decision 2026-08-08). Isa to confirm in OWNER_CHECKS_phase4.md, with 'Add your measurements' opening onboarding.
Row 34 built: Goals declutter, compact 13 pt segments. Isa to confirm size and es/fr text.
Row 35 built: legal links open lume.fit in the in-app browser. Legal text owned by Isa. Deploy web/ to lume.fit before submission (OWNER_CHECKS).
Owner check pending: 20, 23, 26, 27, 32, 33.

## Round log
Round 1: row 42 built.
Round 2: row 34 chosen. Rejected by validator (8 steps, branch rule missing).
Round 3: row 34 rewritten. Built.
Rounds 4 to 6: row 35 rejected twice by validator, then built.
Round 7: row 35 built.
Round 8: row 36 chosen. Rejected by validator (more than one screen or component).
Round 9: row 36 rewritten to one component per round.

## Problems from earlier rows (not fixed, see NEXT)
Food tab and Nutrition show 0 targets with no measurements (no prompt). No Settings screen edits measurements.
Goals: 'Very active' sits at the 11-character limit in a four-way segment. Activity control and Goal and Activity labels are English only in es and fr.
legal.privacy and legal.terms strings are unused; removing them needs Isa's go-ahead (es and fr edits).

## NEXT (Isa, in this order)
1. URGENT: confirm gemini-3.5-flash-lite is live (2.5 flash shut 1 Dec); run the live scan once; rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro; set E2E_EMAIL (row 23).
3. OWNER_CHECKS_phase4.md; hosted migrations first; deploy web/ to lume.fit.
4. Decide: Meals today date source (nutrition.tsx:73). Label scan ml stored as quantityG stays (DECISIONS_LOG.md:17882).
5. goals.go:405 floor 1200 when sex unknown vs app 1500.
6. Rounding: label scan kcal; serving drift; chip vs barcode at .x5 edges.
7. Product: no undo after Food tab delete or edit; barcode 'Photograph label' passes time-of-day slot; saved foods 4xx shows no message; win back Back goes to Home; exercise progress labels all kg.
8. Decide: Food tab and Nutrition with no measurements (add a prompt, or leave at 0).

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens. Row 33: seeded recapture, tap tool approval, legal review text, support address on 6.7 screen.

## Parked (polish, post launch)
followToday() then selectedFoodDate() repeats (quick-add, label-scan, SavedMealsList, RecipesList). Per 100 g maths in detailRescale.ts:14 and recipeIngredient.ts:24. Local SLOTS and round1 in label-scan.tsx:47,49. Read-again-on-day-change repeated in calendar.tsx:38, (tabs)/gym.tsx:118, (tabs)/index.tsx:95. Test duplicates in property files and labelScan.numbers.render. Barcode first serving rounding (detail.tsx:271). Food tab pull to refresh blanks rows to skeletons. roundFigure rounds 0.04 g to 0. Data: mixed-unit muscle totals, heaviest set reps, plan UTC fallback, best set window, withCalorieFloor decimal. Test warnings non-failing. Prettier differences in touched files (not a gate).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Double tap guards on food sheet, SwipeableRow, usePushOnce. AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Saved foods and unsent saves kept after expiry or 401. Whole-number mode: comma is thousands. No Idempotency-Key without Isa. Pin current rounding; never widen a limit to hide a bug. Mutation-check any test that passes first run. Blank measurements never produce targets (row 42). Goals compact segments accepted (row 34), pending Isa. Legal links open lume.fit in the in-app browser (row 35). Row 36 done one component per round (validator). Jev advisory only.

## Gotchas
Run nvm use 22 first (node -v v22.23.5). Jest --ci, TZ Australia/Adelaide. Go and verify need LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable. Keep LUME_TEST_LIVE_AI unset. Use go test -count=1. Make mutations with the Edit tool, back up first, confirm with cmp. loop/NOTES_phase4.md changes outside our edits: never edit it. Work only on loop/phase4. New strings in en only (override 1). Simulator flows only in row 23 and the soak rows.