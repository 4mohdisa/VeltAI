HANDOVER: loop/phase4, Row 31 soak, rounds 330 to 346

ROWS
No PHASE4_ROWS.md row changed status. Row 31 is still in soak, and nothing is in progress.

BUILT (each fix has a render test that failed on the old code, unless marked test-only)
Held-row sweep: a re-read no longer swaps content already on screen for a skeleton.
- src/app/gym/history.tsx: gymHistoryKeepsRows
- src/app/(tabs)/food.tsx (meal list, calories card, meal history link): foodTabKeepsRows
- src/app/(tabs)/index.tsx (macros, streak, gym card, via local gymRead and foodRead flags): todayKeepsRows
- src/app/profile/index.tsx (gymSettled flag): profileKeepsGymStats
- src/app/dashboard/nutrition.tsx (weekSettled flag, and the calorie ring uses pending): nutritionWeekKeepsChart, nutritionCaloriesKeepsRing
- src/app/(tabs)/gym.tsx: the streak uses gymRead, so neither the dev seed nor a failed first read shows a count: gymStreakSeed, gymFailedFirstRead
- Test-only updates (source-text or label pins): hydrationErrorScreens, summaryNoFabrication, gymStreakSkeleton.
- src/app/gym/log-session.tsx: left unchanged on purpose. It holds no rows on a retry, and its skeleton gates the save.

LAST CHECKPOINT (rounds 345 to 346)
tsc 0 errors. Jest 707 suites and 5,879 tests passing. Go race with -count=1: 50 packages ok, no races.

DECISIONS
- "Held" means a read landed on this screen, not that the store is non-empty, because stores start with a dev seed. On Profile and Nutrition, any settled read counts as held, because they show stored values with a notice after a failure.
- Fix on the screen only; shared hooks stay unchanged.
- Use closeOrFallback for every close or back, and pushOnce for every push.

GOTCHAS
- Source-text node suites pin exact lines. Grep src/__tests__ for the screen's file name and run those too.
- Re-render with a fresh element; the same element lets React skip the update.
- On the Gym tab, calendar day digits use statSmall, so scope finders to the strip card.
- go test without -count=1 reuses cached results.
- Use Node 22, TZ=Australia/Adelaide, Jest --ci, and xargs for file lists. No git commands.

FOR ISA
- Food tab: a Retry after a failed read hides the calories card and link until the read succeeds. Product decision needed.
- A 402 in Ask Lume shows a false "no answer" message.
- saveScannedItem has no check that a row is still ready.
- aiBrain.ts:231 opens consent with plain navigate.
- The week strip label may wrap on narrow phones.
- Privacy's Back with nothing behind it goes home, not Profile.
- App-wide double back (parked).

NOT FIXED
- At midnight, Today's macro rows show the new day's store (zeros) during the re-read.
- The strip finder is duplicated in two Gym tests.

NEXT
Get Isa's Food tab Retry decision, then continue the soak sweep on screens not yet covered.