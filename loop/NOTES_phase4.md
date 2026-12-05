# Lume Loop Notes: Phase 4 (round 1587)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never run git, never read .git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never ask, prettier --write or jest -u. One follow-up per flagged task, then park. Simulator only in rows 23 and soak. Prompt cap 5 steps. Prompts end with DONE, CHECKED, BLOCKED, NEXT.

## Status
41 rows: 39 BUILT (owner check pending: 20, 23, 26, 27, 32; 33 partial), 2 PARTIAL (23 no Maestro, 31 soak). None EXACT, none DIFFERENT.

## Row 31 soak
Clean streak: 5 of 10 (1581 to 1585). Round 1586 fixed recent foods with no weight (basisOf, hooks.ts); its rounding item is parked.
Last green checkpoint: 1585 (tsc 0, Jest 625 suites, 5240 tests, 10 snapshots, Go race 49 plus migrations ok, verify exit 0).
Plan: 1587 recipe search kcal per 100 g formatting (running). 1588 property tests on serving rescale. 1589 checkpoint. Then review, property, checkpoint.
Exit: gates green, Row 23 BUILT (owner check pending) once flows written, 10 clean rounds in a row.

## Spotted, not fixed (parked)
Finding (b): rounded kcal per 100 g in recents compounds in recipe scaling (needs unrounding; under serving drift decision).
Merge four detailSubject property files into one (after 1589). Duplicates: todayISO (mappers.ts), isoDaysAgo (history.tsx) vs isoDate and addDays in foodDays.ts (import cycle); per-100 g scaling written 3 times (barcode, new recipe, label scan); 401 check in 3 places; CALORIE_TARGET_MIN used only by a pinning test; rescale helper mirrors private rounding in detail.tsx; local-date builder written 4 times.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec. Run live scan; rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro; set E2E_EMAIL. Row 23 flows written; run blocked.
3. Owner steps in OWNER_CHECKS; hosted migrations first.
4. Decide: serving drift (per-100 g basis on logged rows, or accept), including finding (b). In OWNER_CHECKS.
5. Decide: server PUT /api/goals 1200 floor when sex unknown vs app 1500 (goals.go:405). In OWNER_CHECKS.
6. Decide: Meals today (nutrition.tsx:73) lists Food tab day; ring uses today.
7. Decide batch: double tap log; food search server clamp; negative or unreadable macros; blank or zero serving; 0 reps; rename after timeout; oz and slice units; uncapped decimal overflow; dev warning bar; as-logged chip rounding; '1,000' parsing; decimal comma in whole-number pad; server food name length.
8. Allow moving seedOf and unitOf into a pure module?
9. Row 33: ranked ChatGPT fixes come back as rows.
10. Exercise-progress labels all weights kg; needs progress unit and lb key.
11. Win back: Back goes to Home; point it at Subscription too?
12. Saved foods Add: double tap guard?
13. Saved food refused with a 4xx other than 401 stays local, no message. Show an error? (also in OWNER_CHECKS)
14. Food tab has no undo after delete or edit. Product question.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, blank macro as 0 g, non-ASCII digits, minus sign, unknown units, 0 g save, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.

## Parked
Food sheet: a double tap can still open a second confirm. MorningBriefCard hard-coded English (do not translate). Row 33 groups 3 to 13. Test tidy: merge parser property files, slim numberEntryBarProperties, round1 copied thrice, rename customFoodValues.ts, goalProperties own generator (use shared pickFrom). Console noise. Food logs GET timeout in full runs. Gym leave alert Save; sign in dots; weight caption codes; lone '.' in boxes; Button double-press guard (generic); ring skeleton follows Food tab day. Data: label scan ml as quantityG; mixed-unit muscle totals; heaviest set reps; createTemplate bounds; plan UTC fallback; 400+ digit decimals; best set window; withCalorieFloor decimal above floor (corrupt record only). TodayCard focus revalidate test. detail.tsx hand-checks session and mounted flag (kept: failure toast must show after close).

## Decisions
Calorie floor 1500 (1200 female), one helper withCalorieFloor, also used by clampCalories. Stored calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Double tap guards: the food sheet reuses its done flag; SwipeableRow opens one confirm at a time. AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Saved foods kept on 401. Unsent saves kept after expiry. Check queueSession() before toast or navigation after a waiting write. Whole-number mode: comma is thousands. '1,000' reads 1. Uncapped decimals pinned unset. No Idempotency-Key without Isa. seededPick, not fast-check. Pin design choices in tests. Double push fixed with usePushOnce. Background reads fail silently; load or refetch shows error. Win back Back keeps home fallback. Mutation-check any test that passes first run. Pinned-wording tests edited to new wording. Checkpoint rounds change no files unless a gate is red; checksums confirm it. New bug gets failing test first. Basis rounding drift: pinned limit 0.5 + 0.5 x (original g / new g) kcal. Shared rescale helper in src/__tests__/helpers/servingRescale.ts. Never run git in prompts. Flag 'type check or tests failed or not run' is spurious when no file changed; run tsc when files change. Jev advisory only; brief forbids asking. Prompt cap 5 steps. 1587: chose recipe kcal formatting over planned property tests (flagged task's rounding item waits on Isa).

## Gotchas
Node 22.23.5 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci, perl alarm (no timeout command), TZ Australia/Adelaide. Run Jest from repo root inside bash -c; use --runTestsByPath for lists. Go and verify need LUME_TEST_DATABASE_URL (postgres://localhost:5432/lume_test_local?sslmode=disable). reactCompiler on: mocked hooks must be stores. Module-level stores persist across tests: reset in beforeEach. phase14Regression pins screen source text. Test files do not go in src/app (router). Simulator AA9F02B4-2BA9-4651-973D-8733ABA5A6AC. Logs in /tmp/lume-soak/. Checkpoints matter: running only named files missed a regression once.