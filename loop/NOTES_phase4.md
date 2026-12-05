# Lume Loop Notes: Phase 4 (round 1508)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only; read .git/HEAD, never run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never ask, prettier --write or jest -u. One follow-up per flagged task, then park. Simulator only in rows 23 and soak. Prompts: MAX 5 numbered steps, branch rule, end with DONE, CHECKED, BLOCKED, NEXT.

## Status
41 rows in PHASE4_ROWS.md: 39 BUILT (owner check pending: 20, 23, 26, 27, 32; 33 partial), 2 PARTIAL (23 no Maestro, 31 soak). None EXACT, none DIFFERENT.

## Row 31 soak
Clean streak: 0. Round 1507 fixed freeze.tsx midnight Done bug (useLocalDay), so the streak reset. Test: src/__tests__/render/freezeMidnight.render.test.tsx.
Last green checkpoint: 1505 (tsc 0, Jest 599 suites, 5,137 tests, snapshots 10).
1508: winback.tsx bug hunt (method: read screen code). Result pending.
Exit: gates green, Row 23 done, 10 clean rounds in a row. Row 23 is the blocker.

## NEXT (Isa)
1. URGENT: Gemini scan model shut 1 Dec. Run a live scan; rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro; set E2E_EMAIL (+clerk_test). Row 23 is blocked on this.
3. Owner steps (OWNER_CHECKS); hosted migrations first.
4. Decide: Meals today (dashboard/nutrition.tsx:73) lists the Food tab's day; ring and totals use today. Fix: useFoodLog(today) at 73, ring skeleton at 140; update nutritionMealsToday and nutritionMidnight render tests.
5. Decide: double tap log on recipes and saved meals; food search server clamp; refuse negative or unreadable macros, blank or zero serving, 0 reps; rename after timeout; units oz and slice; uncapped decimal overflow; dev warning bar; as-logged chip rounding; '1,000' parsing; decimal comma in whole-number pad ('12,5' reads 125); server length limit on food names.
6. es and fr for labelScan strings and gymSession.padWeightUnit.
7. Allow moving seedOf and unitOf into a pure module?
8. Row 33: ranked ChatGPT fixes come back as rows.
9. Decide: exercise-progress.tsx labels all weights kg; lb sets show as kg, best set compares mixed units. Needs a progress unit and lb key.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, blank macro as 0 g, non-ASCII digits, minus sign, unknown units, 0 g save, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.

## Parked
todayISO dedupe (cycle). Row 33 groups 3 to 13. Test tidy: merge parser property files, slim numberEntryBarProperties, round1 copied thrice, rename customFoodValues.ts, expo-router mock lacks useNavigation. Console noise. Food logs GET timeout in full runs. After es and fr: drop gymSession.padWeight, unitKg. UI: Gym leave alert Save, sign in dots 7 of 11, weight caption codes, lone '.' in boxes, Button lacks double-press guard, ring skeleton follows Food tab day, freeze sheet has no caption when Done is off for a non-yesterday workout, empty state Log gym session button lacks double-tap guard. Data: label scan ml as quantityG, mixed-unit muscle totals, heaviest set reps, createTemplate bounds, custom food no queueSession check, plan UTC fallback, 400+ digit decimals, no server length limit on food names, exercise-progress empty name runs a full library search, best set window differs (8 sessions bodyweight, full history weighted).

## Decisions
Calorie floor 1500 (1200 female). Deletion: Clerk first; 404 = deleted. AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Check queueSession() before toast or navigation after a write. Whole-number mode: comma is thousands. RN tests are *.render.test.tsx in src/__tests__. Unsent saves kept after expiry. kgPerLb in gym/schedule.go kept. No Idempotency-Key without Isa. seededPick, not fast-check. Pin design choices in tests. Gym set unit stored with the row. Uncapped decimals pinned unset. '1,000' reads 1. Stop needs Row 23 and 31 done. Ask not allowed. Jev low confidence: prefer small soak rounds. A new bug gets a failing test first.

Gotchas: Node 22.23.5 via nvm (~/.nvm/versions/node/v22.23.5/bin). Jest --ci, perl alarm (no timeout command), TZ Adelaide, bash -c. verify needs LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable. Mid-file TZ change never reaches Date. reactCompiler on: mocked hooks must be stores. New route goes in authz_routes_test.go. Never pgrep -fl on node. Simulator AA9F02B4-2BA9-4651-973D-8733ABA5A6AC.