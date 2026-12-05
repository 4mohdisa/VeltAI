# Lume Loop Notes: Phase 4 (round 1502)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only; read .git/HEAD, never run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never ask, prettier --write or jest -u. One follow-up per flagged task, then park. Simulator only in rows 23 and soak. Prompts: max 5 steps (loop limit), branch rule, end with DONE, CHECKED, BLOCKED, NEXT.

## Status
33 rows: 31 BUILT (owner check pending: 20, 23, 26, 27, 32; 33 partial). 23 PARTIAL (no Maestro). 31 PARTIAL (soak). None EXACT.

## Row 31 soak
Clean streak: 5 (1495 to 1499). Last reset 1489.
Checkpoint 1500: full verify green (tsc 0, lint 0 warnings, Jest 599 suites and 5,137 tests, i18n parity, Go race 49 packages, migrations 10, secrets clean, manifest OK).
Round 1501: soak bug hunt on the gym session screen, no new bug.
Round 1502: Row 30 doc tidy (count fix in PHASE4_ROWS.md). Not a soak round, streak unchanged at 5.
Queue: next clean soak round; Maestro once installed. Exit: streak 10, gates green.

## NEXT (Isa)
1. URGENT: Gemini scan model shut 1 Dec 2026. Run one live scan; rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro; set a +clerk_test E2E_EMAIL.
3. Owner steps (OWNER_CHECKS); hosted migrations first.
4. Decide: Meals today (dashboard/nutrition.tsx:73) lists the Food tab's day; ring and totals use today. Fix: useFoodLog(today) at 73, ring skeleton at 140; update nutritionMealsToday and nutritionMidnight render tests.
5. Decide: double tap log on recipes and saved meals; food search server clamp; refuse negative or unreadable macros, blank or zero serving, 0 reps; rename after timeout; units oz and slice; uncapped decimal overflow; dev warning bar; as-logged chip rounding; '1,000' parsing; decimal comma in whole-number pad ('12,5' reads 125); server length limit on food names.
6. es and fr for labelScan strings and gymSession.padWeightUnit.
7. Allow moving seedOf and unitOf into a pure module?
8. Row 33: ranked ChatGPT fixes come back as rows.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, blank macro as 0 g, non-ASCII digits, minus sign, unknown units, 0 g save, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.

## Parked
todayISO dedupe (cycle). Row 33 groups 3 to 13. Test tidy: merge parser property files, slim numberEntryBarProperties, round1 copied thrice, rename customFoodValues.ts, expo-router mock lacks useNavigation. Console noise. Food logs GET timeout in full runs. After es and fr: drop gymSession.padWeight, unitKg. UI: Gym leave alert Save, sign in dots 7 of 11, weight caption codes, lone '.' in boxes, Button lacks double-press guard, ring skeleton follows Food tab day. Data: label scan ml as quantityG, mixed-unit muscle totals, heaviest set reps, createTemplate bounds, custom food no queueSession check, plan UTC fallback, 400+ digit decimals.

## Decisions
Calorie floor 1500 (1200 female). Deletion: Clerk first; 404 = deleted. AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Check queueSession() before toast or navigation after a write. Whole-number mode: comma is thousands. RN tests are *.render.test.tsx in src/__tests__. Unsent saves kept after expiry. kgPerLb in gym/schedule.go kept. No Idempotency-Key without Isa. seededPick, not fast-check. Pin design choices in tests. Gym set unit stored with the row. Uncapped decimals pinned unset. '1,000' reads 1. Jev ask and stop signals: ask not allowed; stop needs Row 23 and 31 done.

Gotchas: Node 22.23.5 via nvm. Jest --ci, perl alarm, TZ Adelaide, bash -c. verify needs LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable; first red gate hides the rest. Mid-file TZ change never reaches Date. reactCompiler on: mocked hooks must be stores. New route goes in authz_routes_test.go. Never pgrep -fl on node. Simulator AA9F02B4-2BA9-4651-973D-8733ABA5A6AC.