# Lume Loop Notes: Phase 4 (round 1539)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only; read .git/HEAD, never run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never ask, prettier --write or jest -u. One follow-up per flagged task, then park. Simulator only in rows 23 and soak. Prompts: max 5 numbered steps (the loop rejected a 7 step prompt), branch rule in every prompt, end with DONE, CHECKED, BLOCKED, NEXT.

## Status
41 rows in PHASE4_ROWS.md: 39 BUILT (owner check pending: 20, 23, 26, 27, 32; 33 partial), 2 PARTIAL (23 no Maestro, 31 soak). None EXACT, none DIFFERENT.

## Row 31 soak
Clean streak: 0 (reset by 1537 offline flush toast fix).
Last green checkpoint: 1524 (tsc 0 errors, Jest 603 suites and 5,148 tests, 10 snapshots). Go race 1520: 50 packages ok.
Exit: gates green, Row 23 done, 10 clean rounds in a row.

## In progress
Round 1539: checkpoint, read only. Full tsc and full app Jest on Node 22.23.5, no file changes. Round 1538 prompt was rejected (7 steps); rewritten at 5 steps.
1537 offline flush toast counts only the signed-in user's dropped writes (src/lib/offline/queue.ts; test flushDiscardAccount).
1536 freeze sheet account-switch test added, no app change.
1535 gym account-switch audit: no bug, no change.
1534 TodayCard mount reads once. Done.
1533 exercise-progress skips library search on empty name. Done.
1528 closed with no change: newTodaySession saves 'Today' (gymStore.ts:90); no screen shows it.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec. Run a live scan; rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro; set E2E_EMAIL (+clerk_test). Row 23 blocked.
3. Owner steps (OWNER_CHECKS); hosted migrations first.
4. Decide: Meals today (dashboard/nutrition.tsx:73) lists Food tab day; ring uses today.
5. Decide: double tap log on recipes and saved meals; food search server clamp; negative or unreadable macros; blank or zero serving; 0 reps; rename after timeout; oz and slice units; uncapped decimal overflow; dev warning bar; as-logged chip rounding; '1,000' parsing; decimal comma in whole-number pad; server length limit on food names.
6. es and fr for labelScan strings, gymSession.padWeightUnit and gym.freeze.notYesterday.
7. Allow moving seedOf and unitOf into a pure module?
8. Row 33: ranked ChatGPT fixes come back as rows.
9. Decide: exercise-progress labels all weights kg; needs progress unit and lb key.
10. Decide: Win back back button falls back to home; Not now falls back to Subscription. Point back at Subscription too?

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, blank macro as 0 g, non-ASCII digits, minus sign, unknown units, 0 g save, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.

## Parked
todayISO dedupe (import cycle). Row 33 groups 3 to 13. Test tidy: merge parser property files, slim numberEntryBarProperties, round1 copied thrice, rename customFoodValues.ts, expo-router mock lacks useNavigation. Console noise. Food logs GET timeout in full runs. After es and fr: drop gymSession.padWeight, unitKg. UI: Gym leave alert Save; sign in dots 7 of 11; weight caption codes; lone '.' in boxes; Button lacks double-press guard; ring skeleton follows Food tab day; empty state Log gym session double-tap guard. Data: label scan ml as quantityG; mixed-unit muscle totals; heaviest set reps; createTemplate bounds; custom food no queueSession check; plan UTC fallback; 400+ digit decimals; best set window differs. Gym: labels do not follow app language change until reload (low risk). Saved 'Today' label in newTodaySession (low risk). Win back 'Not now' uses router.back (Decide 10). TodayCard has no test for focus revalidate after a failed read. Grep session.date readers for midnight staleness. Freeze sheet gives no reason when Done is off. exercise-progress searches the whole library when name is empty.

## Decisions
Calorie floor 1500 (1200 female). Deletion: Clerk first; 404 = deleted. AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Check queueSession() before toast or navigation after a write. Whole-number mode: comma is thousands. RN tests are *.render.test.tsx in src/__tests__. Unsent saves kept after expiry. kgPerLb in gym/schedule.go kept. No Idempotency-Key without Isa. seededPick, not fast-check. Pin design choices in tests. Gym set unit stored with the row. Uncapped decimals pinned unset. '1,000' reads 1. Stop needs Row 23 and 31 done. Ask not allowed. Jev low confidence: prefer small soak rounds. A new bug gets a failing test first. A double push is a bug; fix with usePushOnce. Background reads fail silently; only load or refetch shows error. Reads that block a write use refetch. todayISO dedupe dropped (import cycle). Win back back button keeps home fallback (Isa may choose). 1537: queue toast fix kept. 1538: rejected by loop (7 steps). 1539: checkpoint, 5 steps; Jev run 58%, kept run.

## Gotchas
Node 22.23.5 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci, perl alarm (no timeout command), TZ Australia/Adelaide, bash -c, never -u. verify needs LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable. reactCompiler on: mocked hooks must be stores. jest.mock factories reference only mock* variables. Local jest.mock('expo-router') factories need useFocusEffect if the screen calls it. New route goes in authz_routes_test.go. Never pgrep -fl on node. Simulator AA9F02B4-2BA9-4651-973D-8733ABA5A6AC. Logs in /tmp/lume-soak/.
