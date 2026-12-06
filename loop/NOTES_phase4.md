# Lume Loop Notes: Phase 4 (round 1627)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never run state changing git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never ask. No prettier --write, no jest -u. One follow-up per flagged task, then park. Simulator only in row 23 and soak. Prompts end with DONE, CHECKED, BLOCKED, NEXT. Step cap 5, 3 screens per prompt. Every prompt names the loop/phase4 branch rule.

## Status
41 rows: 40 BUILT, 1 PARTIAL (31 soak). 0 EXACT, 0 DIFFERENT. Owner check pending: 20, 23, 26, 27, 32, 33. Row 23 BUILT with owner check pending (Maestro not installed).

## Row 31 soak
Clean streak: 2 (1624 full gates; 1626 targeted gates green, no files changed). Round 1625 (method 2, feedback throttle property test) has no report in the handover, so it stays uncounted until a checkpoint confirms it.
Last green checkpoint: 1622 (tsc 0, lint 0, Jest 633 suites, 5391 tests, 10 snapshots, Go race 50 ok, verify 0). 1620 not green, not counted. Next checkpoint due after 1627 if the gates need a full run.
Method order: 1 read screen code, 2 behaviour or property test, 3 review recent Phase 4 changes. Repeat.
Round 1627: method 1, food detail sheet (src/app/food/detail.tsx, src/lib/food/detailSubject.ts) for stale data after edit or delete.
Round 1628: method 2, behaviour test of detail sheet serving edit and saved values.
Fixed 1623: fibre total counted ready and failed scans (summaryCards.ts, now countsInTotals; test in fibrePipeline.test.ts; mutation checked).
Round log gaps 1586, 1600, 1601: no recorded fix. Do not guess.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec. Run live scan; rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro; set E2E_EMAIL (row 23 run).
3. Owner steps in OWNER_CHECKS; hosted migrations first.
4. Decide: label scan kcal rounding (keep twice, or pin 1 kcal to 0).
5. Decide: serving drift (per-100 g basis or accept, incl. kcal compounding).
6. Decide: chip vs barcode seed rounding at .x5 edges (22.5 g at 6 g: 1.4 seed, 1.3 chip).
7. Decide: PUT /api/goals 1200 floor when sex unknown (goals.go:405) vs app 1500.
8. Decide: Meals today (nutrition.tsx:73) lists Food tab day; ring uses today.
9. Decide batch: double tap log; food search clamp; negative or unreadable macros; blank or zero serving; 0 reps; rename after timeout; oz and slice units; uncapped decimal overflow; chip rounding; '1,000' parsing; decimal comma; server food name length.
10. Allow moving seedOf and unitOf into a pure module?
11. Row 33: ranked ChatGPT fixes come back as rows.
12. Exercise-progress labels all weights kg; needs progress unit and lb key.
13. Win back: Back goes to Home; point it at Subscription too?
14. Saved foods Add: double tap guard?
15. Saved food refused with 4xx other than 401 stays local, no message. Show error?
16. Food tab has no undo after delete or edit (product question).
17. Barcode 'Photograph label' passes time-of-day slot when no meal chosen. Confirm intent.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, blank macro as 0 g, non-ASCII digits, minus sign, unknown units, 0 g save, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens. Row 33: seeded recapture (Clerk dev key or local auth bypass), tap tool approval, legal review text, support address on 6.7.

## Parked
Detail sheet rescale to src/lib/food. Source-text tests to behaviour checks. Label scan kcal rounded twice; serving edit does not rescale; reading screen has no Cancel. Per-100 g maths repeated in label-scan and detail. CALORIE_TARGET_MIN used only by a pin. Detail second delete confirm deletes nothing. MorningBriefCard hard-coded English. Dev only English labels. Extra-angle Use gives no feedback. Test tidy: property files, round1 copies, customFoodValues rename. Local-date builder copies. Console noise. Food logs GET timeout in full runs. Data: label scan ml as quantityG; mixed-unit muscle totals; heaviest set reps; createTemplate bounds; plan UTC fallback; 400+ digit decimals; best set window; withCalorieFloor decimal; TodayCard focus test. weekOf, monthGrid, addMonths could join localDate.ts. foodDates.test.ts builds today itself. Rescale helper checks fibre one way only. Macros chart top label reads '1g' on an empty week (nutrition.tsx:104, :170), cosmetic. Food tab totals at food.tsx ~172 and ~195 sum only ready rows; correct only while failed rows stay at zero (not changed).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Double tap guards: food sheet done flag; SwipeableRow one confirm at a time. AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Saved foods and unsent saves kept after expiry or 401. Check queueSession() before toast or navigation after a waiting write. Whole-number mode: comma is thousands. Uncapped decimals pinned unset. No Idempotency-Key without Isa. seededPick, not fast-check. Pin pure design choices in tests. usePushOnce prevents double push. Background reads fail silently. Win back Back keeps home fallback. Mutation-check any test that passes first run. Pinned wording tests edited to new wording. Checkpoint rounds change no files unless a gate is red. Basis rounding drift: pinned limit 0.5 + 0.5 x (original g / new g) kcal. Shared rescale helper in src/__tests__/helpers/servingRescale.ts. Recipe edit rounds half kcal up. Barcode seed uses ingredientFrom. Pin current rounding; never widen a limit to hide a bug. Jev advisory only. Row 33: PDF built from /tmp PNGs; raw PNGs not in repo; SCREEN_PACK/ gitignored. Row 23 BUILT (owner check pending). Onboarding targets without measurements show setup prompt. Prompt step cap 5. Loop owner: verify needs a longer timeout and an exit code written to each log; Go runs need -count=1.
Round 1627: method 1 by cycle order; method 2 queued for 1628.
Round 1626: method 3 targeted, no files changed, tsc 0, 4 suites 52 tests green.

## Gotchas
Node 22.23.5, Jest --ci, TZ Australia/Adelaide. Go and verify need LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable. reactCompiler on: mocked hooks must be stores; probes use mountHook. Module-level stores persist: reset in beforeEach. Simulator AA9F02B4-2BA9-4651-973D-8733ABA5A6AC. Logs in /tmp/lume-soak/. Exclude backend/.env from checksums. zsh does not split variables: use bash -c. Targeted runs miss react-hooks/globals errors and source-text tests; checkpoint catches them. findAll on text matches each Text layer: dedupe. Quoted heredocs break inside bash -c; use the Edit tool. Never run git state changes; read .git/HEAD only. localDate.pin.test.ts and foodStore.ts can change on disk outside our edits: check before editing.