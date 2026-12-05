# Lume Loop Notes: Phase 4 (round 1524)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only; read .git/HEAD, never run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never ask, prettier --write or jest -u. One follow-up per flagged task, then park. Simulator only in rows 23 and soak. Prompts: max 8 numbered steps, branch rule stated in every prompt, end with DONE, CHECKED, BLOCKED, NEXT.

## Status
41 rows in PHASE4_ROWS.md: 39 BUILT (owner check pending: 20, 23, 26, 27, 32; 33 partial), 2 PARTIAL (23 no Maestro, 31 soak). None EXACT, none DIFFERENT.

## Row 31 soak
Clean streak: 0. Round 1523 fixed Gym history midnight labels (src/app/gym/history.tsx, test gymHistoryMidnight.render.test.tsx). Round 1520 checkpoint was green.
Rounds 1512 to 1515 changed shared code (usePushOnce, useRevalidateOnReturn in nav.ts, useApi revalidate keeps data).
Last green checkpoint: 1520 (tsc 0 errors, Jest 602 suites and 5,147 tests, Go race 50 packages).
Round 1524: checkpoint (tsc and full app Jest, no edits). Result pending.
Exit: gates green, Row 23 done, 10 clean rounds in a row. Row 23 is the blocker.

## In progress
Nothing open. Next: grep sweep of other readers of saved session.date labels (same midnight and language problem), and newTodaySession English 'Today' at src/lib/data/gymStore.ts:90.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec. Run a live scan; rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro; set E2E_EMAIL (+clerk_test). Row 23 blocked.
3. Owner steps (OWNER_CHECKS); hosted migrations first.
4. Decide: Meals today (dashboard/nutrition.tsx:73) lists the Food tab day; ring uses today. Fix: useFoodLog(today) at 73, ring skeleton at 140.
5. Decide: double tap log on recipes and saved meals; food search server clamp; refuse negative or unreadable macros, blank or zero serving, 0 reps; rename after timeout; oz and slice units; uncapped decimal overflow; dev warning bar; as-logged chip rounding; '1,000' parsing; decimal comma in whole-number pad; server length limit on food names.
6. es and fr for labelScan strings and gymSession.padWeightUnit.
7. Allow moving seedOf and unitOf into a pure module?
8. Row 33: ranked ChatGPT fixes come back as rows.
9. Decide: exercise-progress labels all weights kg; needs progress unit and lb key.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, blank macro as 0 g, non-ASCII digits, minus sign, unknown units, 0 g save, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.

## Parked
Win back 'Not now' uses router.back, not closeOrFallback. TodayCard focus revalidate: no test for a stale card after a failed read. todayISO dedupe (import cycle). Row 33 groups 3 to 13. Test tidy: merge parser property files, slim numberEntryBarProperties, round1 copied thrice, rename customFoodValues.ts, expo-router mock lacks useNavigation. Console noise. Food logs GET timeout in full runs. After es and fr: drop gymSession.padWeight, unitKg. UI: Gym leave alert Save; sign in dots 7 of 11; weight caption codes; lone '.' in boxes; Button lacks double-press guard; ring skeleton follows Food tab day; freeze sheet caption when Done off; empty state Log gym session double-tap guard. Data: label scan ml as quantityG; mixed-unit muscle totals; heaviest set reps; createTemplate bounds; custom food no queueSession check; plan UTC fallback; 400+ digit decimals; exercise-progress empty name runs full library search; best set window differs. Gym history: session.date label readers elsewhere; labels do not follow app language change until reload; newTodaySession English 'Today' (gymStore.ts:90).

## Decisions
Calorie floor 1500 (1200 female). Deletion: Clerk first; 404 = deleted. AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Check queueSession() before toast or navigation after a write. Whole-number mode: comma is thousands. RN tests are *.render.test.tsx in src/__tests__. Unsent saves kept after expiry. kgPerLb in gym/schedule.go kept. No Idempotency-Key without Isa. seededPick, not fast-check. Pin design choices in tests. Gym set unit stored with the row. Uncapped decimals pinned unset. '1,000' reads 1. Stop needs Row 23 and 31 done. Ask not allowed. Jev low confidence: prefer small soak rounds. A new bug gets a failing test first. todayISO dedupe dropped (import cycle). 1513: My Workouts stale list and double tap fixed. 1514: useRevalidateOnReturn in src/lib/nav.ts shared by templates and schedule. 1515: useApi revalidate keeps loaded data on failure. 1520: checkpoint green. 1523: Gym history day labels built at render from stored ISO day, redraw at midnight via useLocalDay; rows without stored day keep saved label.

## Gotchas
Node 22.23.5 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci, perl alarm (no timeout command), TZ Australia/Adelaide, bash -c, never -u. verify needs LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable. Mid-file TZ change never reaches Date. reactCompiler on: mocked hooks must be stores. New route goes in authz_routes_test.go. Never pgrep -fl on node. Simulator AA9F02B4-2BA9-4651-973D-8733ABA5A6AC. Logs in /tmp/lume-soak/.