# Lume Loop Notes: Phase 4 (round 1561)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only; never run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never ask, prettier --write or jest -u. One follow-up per flagged task, then park. Simulator only in rows 23 and soak. Prompts: max 5 steps, one screen or component per prompt, branch rule in every prompt, end with DONE, CHECKED, BLOCKED, NEXT.

## Status
41 rows: 39 BUILT (owner check pending: 20, 23, 26, 27, 32; 33 partial), 2 PARTIAL (23 no Maestro, 31 soak). None EXACT, none DIFFERENT.

## Row 31 soak
Clean streak: 0 (1560 fixed delete account reopen bug, failing test first; 1558 fixed delete account too).
Last green checkpoint: 1559 (tsc 0 errors, Jest 618 suites, 5195 tests). Go race green at 1540.
Exit: gates green, Row 23 done, 10 clean rounds in a row.

## In progress
1561: full checkpoint (tsc and full Jest) after 1560. No files change. If green, the clean streak starts at 1561.
Open for PHASE4_ROWS.md: add lines for 1559 and 1560 to Row 31 notes in the next round that changes files.

## Recent (done)
1560 delete account reopen opens on final step while delete runs (src/app/profile/delete-account.tsx). 1559 checkpoint green. 1558 delete account in-flight store (module zustand, keyed by queue session). 1557 delete account clean. 1556 checkpoint green. 1555 stale consent pin (test only). 1554 checkpoint red (same pin). 1553 useStillHere (src/lib/useMounted.ts) on photo capture and label scan. 1552 label scan leave guard. 1551 photo capture leave guard. 1545 Ask Lume ignores replies after close. 1537 offline flush toast counts signed-in user only. 1534 TodayCard reads once. 1529 Win back Not now uses closeOrFallback. 1508/1509 usePushOnce on Win back and Subscription. 1512/1514 useRevalidateOnReturn on My Workouts and My schedule.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec. Run a live scan; rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro; set E2E_EMAIL (+clerk_test). Row 23 blocked.
3. Owner steps (OWNER_CHECKS); hosted migrations first.
4. Decide: Meals today (dashboard/nutrition.tsx:73) lists Food tab day; ring uses today.
5. Decide the batch: double tap log; food search server clamp; negative or unreadable macros; blank or zero serving; 0 reps; rename after timeout; oz and slice units; uncapped decimal overflow; dev warning bar; as-logged chip rounding; '1,000' parsing; decimal comma in whole-number pad; server length limit on food names.
6. es and fr for labelScan strings, gymSession.padWeightUnit and gym.freeze.notYesterday.
7. Allow moving seedOf and unitOf into a pure module?
8. Row 33: ranked ChatGPT fixes come back as rows.
9. Decide: exercise-progress labels all weights kg; needs progress unit and lb key.
10. Decide: Win back back button falls back to home; Not now uses router.back. Point back at Subscription too?
11. Decide: Saved foods Add has no double tap guard (double log may be deliberate).

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, blank macro as 0 g, non-ASCII digits, minus sign, unknown units, 0 g save, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.

## Parked
todayISO dedupe (import cycle). Row 33 groups 3 to 13. MorningBriefCard hard-coded English strings (Good morning, Good afternoon, Good evening, Read more): not a bug under English-only override, do not translate. Test tidy: merge parser property files, slim numberEntryBarProperties, round1 copied thrice, rename customFoodValues.ts, expo-router mock lacks useNavigation. Console noise. Food logs GET timeout in full runs. After es and fr: drop gymSession.padWeight, unitKg. UI: Gym leave alert Save; sign in dots 7 of 11; weight caption codes; lone '.' in boxes; Button lacks double-press guard; ring skeleton follows Food tab day; empty state Log gym session double-tap guard. Data: label scan ml as quantityG; mixed-unit muscle totals; heaviest set reps; createTemplate bounds; custom food no queueSession check; plan UTC fallback; 400+ digit decimals; best set window differs. Gym: labels do not follow app language change until reload. Saved 'Today' label in newTodaySession (gymStore.ts:90, low risk). TodayCard no test for focus revalidate after a failed read.

## Decisions
Calorie floor 1500 (1200 female). Deletion: Clerk first; 404 = deleted. Delete account in-flight guard is a module zustand store keyed by queue session (1558); a reopened screen opens on the final step while a delete runs (1560). AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Check queueSession() before toast or navigation after a write. Whole-number mode: comma is thousands. RN tests are *.render.test.tsx in src/__tests__. Unsent saves kept after expiry. kgPerLb in gym/schedule.go kept. No Idempotency-Key without Isa. seededPick, not fast-check. Pin design choices in tests. Gym set unit stored with the row. Uncapped decimals pinned unset. '1,000' reads 1. Stop needs Row 23 and 31 done. Ask not allowed. A new bug gets a failing test first. A double push is a bug; fix with usePushOnce. Background reads fail silently; only load or refetch shows error. Reads that block a write use refetch. todayISO dedupe dropped (import cycle). Win back back button keeps home fallback (Isa may choose). Mutation-check a test that passes on first run. A test that asserts a bug is corrected with its wording. Pinned-wording tests are edited to the new wording; order checks stay. Prompt step cap is 5; one screen or component per prompt. Never run git. Checkpoint rounds change no files. 1560: bug hunt chosen over checkpoint. 1561: full checkpoint chosen over bug hunt (1560 changed delete account; last full run 1559). Jev run 65% kept.

## Gotchas
Node 22.23.5 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci, perl alarm (no timeout command), TZ Australia/Adelaide, bash -c, never -u. Run Jest from repo root (@/ paths). verify and Go tests need LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable. reactCompiler on: mocked hooks must be stores. jest.mock factories reference only mock* variables. Local jest.mock('expo-router') factories need useFocusEffect if the screen calls it. Shared expo-router mock canGoBack returns true; mock locally for fallbacks. To fire focus more than once, capture callbacks in a mockFocusCallbacks Set. New route goes in authz_routes_test.go. Never pgrep -fl on node. Repo has no Prettier config: ignore prettier --check. Module-level stores persist across tests: reset in beforeEach. phase14Regression.test.ts pins screen source text. Simulator AA9F02B4-2BA9-4651-973D-8733ABA5A6AC. Logs in /tmp/lume-soak/.