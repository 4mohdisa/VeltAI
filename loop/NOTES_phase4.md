# Lume Loop Notes: Phase 4 (round 1569)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only; never run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never ask, prettier --write or jest -u. One follow-up per flagged task, then park. Simulator only in rows 23 and soak. Prompt step cap 8, up to 3 screens or components of one kind. Prompts end with DONE, CHECKED, BLOCKED, NEXT. Every prompt names loop/phase4 and forbids git.

## Status
41 rows: 39 BUILT (owner check pending: 20, 23, 26, 27, 32; 33 partial), 2 PARTIAL (23 no Maestro, 31 soak). None EXACT, none DIFFERENT.

## Row 31 soak
Clean streak: 0. Checkpoint 1567 green. Round 1568 found a bug (in progress, unfixed). Last bug fix: 1566.
Exit: gates green, Row 23 done (BUILT with owner check pending once flows are written), 10 clean rounds in a row.
Rows to add to PHASE4_ROWS.md: 1553, 1558, 1565, 1566.

## Method rotation
Next: checkpoint 1569 (running), then fix 1568 with a failing test first, then property tests, diff review, checkpoint, repeat.

## In progress
1568: onboarding stored calorie target under floor after sex change (read-screen method). Fix next round.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec. Run a live scan; rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro; set E2E_EMAIL (+clerk_test). Row 23 flows written; run blocked.
3. Owner steps in OWNER_CHECKS; hosted migrations first.
4. Decide: Meals today (dashboard/nutrition.tsx:73) lists Food tab day; ring uses today.
5. Decide batch: double tap log; food search server clamp; negative or unreadable macros; blank or zero serving; 0 reps; rename after timeout; oz and slice units; uncapped decimal overflow; dev warning bar; as-logged chip rounding; '1,000' parsing; decimal comma in whole-number pad; server length limit on food names.
6. es and fr for labelScan strings, gymSession.padWeightUnit, gym.freeze.notYesterday.
7. Allow moving seedOf and unitOf into a pure module?
8. Row 33: ranked ChatGPT fixes come back as rows.
9. Exercise-progress labels all weights kg; needs progress unit and lb key.
10. Win back: Back falls back to Home; Not now goes to Subscription. Point Back at Subscription too?
11. Saved foods Add has no double tap guard (double log may be deliberate).
12. Saved food or logged meal refused with a 4xx other than 401 stays in the local list with no message. Show an error?
13. Server PUT /api/goals (backend/internal/goals/goals.go:405) uses a 1200 floor when sex is unknown; app uses 1500. Align to 1500?

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, blank macro as 0 g, non-ASCII digits, minus sign, unknown units, 0 g save, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.

## Parked
todayISO dedupe (import cycle). Row 33 groups 3 to 13. MorningBriefCard hard-coded English (English-only override, do not translate). Test tidy: merge parser property files, slim numberEntryBarProperties, round1 copied thrice, rename customFoodValues.ts, expo-router mock lacks useNavigation, goalProperties own generator (use shared pickFrom). Console noise. Food logs GET timeout in full runs. After es and fr: drop gymSession.padWeight, unitKg. UI: Gym leave alert Save; sign in dots 7 of 11; weight caption codes; lone '.' in boxes; Button lacks double-press guard; ring skeleton follows Food tab day; empty state Log gym session double-tap guard. Data: label scan ml as quantityG; mixed-unit muscle totals; heaviest set reps; createTemplate bounds; plan UTC fallback; 400+ digit decimals; best set window differs. Gym labels follow app language only after reload. Saved 'Today' label in newTodaySession (gymStore.ts:90, low risk). TodayCard no test for focus revalidate after failed read.

## Decisions
Calorie floor 1500 (1200 female), one helper withCalorieFloor for preview and submission. Deletion: Clerk first; 404 = deleted. Delete account in-flight guard is a module zustand store keyed by queue session (1558); reopened screen opens on final step while a delete runs (1560). AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Saved foods kept on 401 too (1562). Check queueSession() before toast or navigation after a write that waits. Whole-number mode: comma is thousands. RN tests are *.render.test.tsx in src/__tests__. Unsent saves kept after expiry. kgPerLb in gym/schedule.go kept. No Idempotency-Key without Isa. seededPick, not fast-check. Pin design choices in tests. Gym set unit stored with the row. Uncapped decimals pinned unset. '1,000' reads 1. Stop needs Row 23 and 31 done. A new bug gets a failing test first. A double push is a bug; fix with usePushOnce. Background reads fail silently; only load or refetch shows error. Reads that block a write use refetch. todayISO dedupe dropped (import cycle). Win back Back keeps home fallback (Isa may choose). Mutation-check any test that passes on first run. Pinned-wording tests are edited to new wording. Checkpoint rounds change no files. Row 23 counts as BUILT (owner check pending) once its flows are written. 1569: checkpoint prompt rewritten after rejection for not naming loop/phase4; it states the no-git and no-change rules.

## Gotchas
Node 22.23.5 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci, perl alarm (no timeout command), TZ Australia/Adelaide, bash -c, never -u. Run Jest from repo root (@/ paths). verify and Go tests need LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable. reactCompiler on: mocked hooks must be stores. jest.mock factories reference only mock* variables. Local expo-router mocks need useFocusEffect if the screen calls it. Shared expo-router mock canGoBack returns true; mock locally for fallbacks. New route goes in authz_routes_test.go. Never pgrep -fl on node. No Prettier config: ignore prettier --check. Module-level stores persist across tests: reset in beforeEach. phase14Regression.test.ts pins screen source text. Simulator AA9F02B4-2BA9-4651-973D-8733ABA5A6AC. Logs in /tmp/lume-soak/.