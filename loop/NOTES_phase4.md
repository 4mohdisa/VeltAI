# Lume Loop Notes: Phase 4 (round 1638)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. No git state changes. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never ask. No prettier --write, no jest -u. One follow-up per flagged task, then park. Simulator only in row 23 and soak. Prompts end with DONE, CHECKED, BLOCKED, NEXT. Max 8 numbered steps, max 3 screens per prompt. Every prompt states the branch rule.

## Status
41 rows: 40 BUILT, 1 PARTIAL (31 soak). 0 EXACT, 0 DIFFERENT. Owner check pending: 20, 23, 26, 27, 32, 33. Row 23 BUILT with owner check pending (Maestro not installed).

## Row 31 soak
Clean streak: 3 of 10 (1635 method 1, 1636 method 2, 1637 method 3 found nothing new).
Last green checkpoint: 1629. Targeted gates 1630 to 1637. Full checkpoint at 1640, or sooner if shared code changes.
Method order: 1638 method 1 (read untouched tab screens), 1639 method 2 (behaviour or property test), 1640 full checkpoint, 1641 method 3.
Fixed: 1623 fibre total (summaryCards.ts). 1630 My dishes double tap (saved.tsx, usePushOnce). 1632 failed scans out of Food totals (food.tsx countsInTotals).
Round log gaps 1586, 1600, 1601: no recorded fix. Do not guess.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec. Run live scan; rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro; set E2E_EMAIL (row 23 run).
3. Owner steps in OWNER_CHECKS; hosted migrations first.
4. Rounding: label scan kcal (keep twice or pin 1 kcal to 0); serving drift (per-100 g basis or accept); chip vs barcode seed at .x5 edges.
5. goals.go:405 floor 1200 when sex unknown vs app 1500.
6. Meals today (nutrition.tsx:73) lists Food tab day; ring uses today.
7. Batch: double tap log; food search clamp; negative or unreadable macros; blank or zero serving; 0 reps; rename after timeout; oz and slice units; uncapped decimal overflow; chip rounding; '1,000' parsing; decimal comma; server food name length.
8. Allow moving seedOf and unitOf into a pure module?
9. Row 33: ranked ChatGPT fixes come back as rows.
10. Exercise-progress labels all weights kg; needs progress unit and lb key.
11. Win back Back goes to Home; point it at Subscription too?
12. Saved foods Add double tap guard; 4xx refusal (other than 401) stays local with no message: show error?
13. Food tab has no undo after delete or edit (product question).
14. Barcode 'Photograph label' passes time-of-day slot when no meal chosen. Confirm intent.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, blank macro as 0 g, non-ASCII digits, minus sign, unknown units, 0 g save, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens. Row 33: seeded recapture (Clerk dev key or local auth bypass), tap tool approval, legal review text, support address on 6.7.

## Parked
Share followToday() then selectedFoodDate() as one helper in foodStore.ts (quick-add.tsx:94, label-scan.tsx:194, SavedMealsList.tsx:116-117, RecipesList.tsx:104-105), after the 1640 checkpoint. Detail sheet rescale to src/lib/food. Source-text tests to behaviour checks. Label scan kcal rounded twice; serving edit does not rescale; reading screen has no Cancel. Barcode first serving scales at exact size, saves grams to 1 dp (detail.tsx:271). Per-100 g maths repeated in detailRescale and recipeIngredient. Unused items and withFibre fields in summaryCards.ts:92-105. Detail tests use English labels in places. CALORIE_TARGET_MIN used only by a pin. Detail second delete confirm deletes nothing. MorningBriefCard hard-coded English. Extra-angle Use gives no feedback. Test tidy: property files, round1 copies, customFoodValues rename. Local-date builder copies; weekOf, monthGrid, addMonths could join localDate.ts. Food logs GET timeout in full runs. Data: label scan ml as quantityG; mixed-unit muscle totals; heaviest set reps; createTemplate bounds; plan UTC fallback; 400+ digit decimals; best set window; withCalorieFloor decimal. Macros chart '1g' label on empty week (cosmetic). Header comments of RecipesList.tsx:2-3, SavedMealsList.tsx:2 and saved.tsx say 'today's current slot'; logs go to the Food tab's shown day. Recipe ingredient edits rescale from the rounded whole kcal.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Double tap guards: food sheet done flag; SwipeableRow one confirm at a time; My dishes usePushOnce. AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Saved foods and unsent saves kept after expiry or 401. Check queueSession() before toast or navigation after a waiting write. Whole-number mode: comma is thousands. Uncapped decimals pinned unset. No Idempotency-Key without Isa. seededPick, not fast-check. Pin pure design choices in tests. Background reads fail silently. Win back Back keeps home fallback. Mutation-check any test that passes first run. Pinned wording tests edited to new wording. Checkpoint rounds change no files unless a gate is red. Basis rounding drift: pinned limit 0.5 + 0.5 x (original g / new g) kcal. Shared rescale helper in src/__tests__/helpers/servingRescale.ts. Recipe edit rounds half kcal up. Barcode seed uses ingredientFrom. Pin current rounding; never widen a limit to hide a bug. Row 33: PDF built from /tmp PNGs; raw PNGs not in repo; SCREEN_PACK/ gitignored. Row 23 BUILT (owner check pending). Onboarding targets without measurements show setup prompt. Loop owner: verify needs a longer timeout and an exit code in each log; Go runs need -count=1. Jev advisory only. 1638 method 1 kept over Jev's refactor pick: soak needs bug-finding rounds, and the refactor touches shared foodStore.ts (resets streak, forces checkpoint). Refactor runs after 1640 checkpoint.

## Gotchas
Node 22.23.5, Jest --ci, TZ Australia/Adelaide. Go and verify need LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable. reactCompiler on: mocked hooks must be stores; probes use mountHook. Module-level stores persist: reset in beforeEach. Simulator AA9F02B4-2BA9-4651-973D-8733ABA5A6AC. Logs in /tmp/lume-soak/. Exclude backend/.env from checksums. Use bash -c; quoted heredocs break inside it, so use the Edit tool. Targeted runs miss react-hooks/globals errors and source-text tests; checkpoint catches them. findAll on text matches each Text layer: dedupe. Never run git state changes. localDate.pin.test.ts and foodStore.ts can change on disk outside our edits: check before editing. usePushOnce needs useFocusEffect in local router mocks. Whole-tree text helper cannot serialise the Food tab; use targeted queries. grep: use plain patterns, not \x27 escapes (missed 35 Food tests in 1637).