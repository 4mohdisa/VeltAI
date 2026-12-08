HANDOVER: loop/phase4, Row 31 soak, rounds 313 to 329

ROWS
No PHASE4_ROWS.md row changed status. Row 31 is still in soak, and nothing is in progress. The loop script keeps the exit counter; do not write the notes file.

BUILT (each fix has a render test that failed on the old code; all built and tested)
- src/app/profile/privacy.tsx: the AI switch opens consent through pushOnce. Test: privacyAiSwitchDoublePush. A later round removed a double blank line.
- src/app/(tabs)/food.tsx: "Save all" saves only rows still marked ready, so a double tap no longer confirms a scan twice with doubled macros. Test: foodTabSaveAllDoubleTap.
- src/app/food/history.tsx: labels come from useLocalDay, and the days are read again when the day changes. Test: foodHistoryMidnight.
- src/components/food/WeekStrip.tsx: the month label comes from the first and last day shown, with both months for a week that spans two. Test: weekStripMonth.
- src/app/food/saved.tsx: the skeleton shows only when no dishes are held, so Retry keeps the rows. Test: savedRetryKeepsRows.
- Test-only changes: phase14Regression now expects pushOnce('/ai-consent'), and WeekStrip.render.test is pinned to 2026-12-09.

CLEAN (soaked, no bug found)
ai-consent.tsx, ai-query.tsx, insights.tsx, calendar.tsx, meals.tsx (with SavedMealsList and RecipesList), and privacy.tsx (three passes; drop it from the soak list).

LAST FULL CHECKPOINT (round 325)
tsc 0 errors; Jest 698 suites and 5,855 tests passing. Two suites have been added since.

DECISIONS
- Use closeOrFallback for every close or back, and pushOnce for every push.
- Fix on the screen only; shared helpers stay unchanged.
- One-tap adds may log again, by design.

FOR ISA
- A 402 in Ask Lume shows a false "no answer" message and clears the question. The fix needs src/lib/data/aiBrain.ts.
- saveScannedItem (src/lib/data/scan.ts:495) has no check that a row is still ready.
- aiBrain.ts:231 opens consent with plain navigate.
- The two-month week strip label may wrap on narrow phones.
- The Privacy AI switch on a failed read (item 294).
- App-wide double back (parked).
- Privacy's Back with nothing behind it goes home, not Profile.
- The handover note "Insights shows its title only while the consent check runs" is out of date: the title always shows.

GOTCHAS
- The Food tab is src/app/(tabs)/food.tsx; src/app/food/index.tsx does not exist.
- Render tests live in src/__tests__/render/.
- Use Node 22 and TZ=Australia/Adelaide. Run Jest with --ci and pass file lists through xargs. No git commands.
- findAll can match one Text more than once; assert length > 0.
- allText fails on history.tsx.
- WeekStrip reads no clock, so pin its props, not timers.
- To prove a test fails on the old code, swap the old condition back in temporarily, then restore the fix.

NEXT
Find any other screen that reads through useHydration and checks isLoading before held rows (the round 327 gap). Then run a full checkpoint.