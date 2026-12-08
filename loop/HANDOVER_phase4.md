HANDOVER: loop/phase4, Row 31 soak, rounds 297 to 312

Rows
No PHASE4_ROWS.md row changed status. Row 31 is still in soak, and nothing is in progress. Bugs fixed in rounds 298 to 301, 305, 307, 309 and 311 each reset the exit counter. The latest rounds:
- 310 and 312 were clean.
- 311 fixed a bug.
- The loop script records the counter; do not write the notes file.

Built (each fix has a render test that failed on the old code)
- 298 src/lib/data/hooks.ts: a day switch clears the last day's read error.
- 299 src/app/food/calendar.tsx: a failed re-read keeps the month under LoadFailedNotice.
- 300 src/app/food/history.tsx: a failed refresh keeps the rows.
- 301 src/lib/data/foodDays.ts: store rows drive week-strip dots.
- 302 hooks.ts useFoodSearch: the "answered" state, so no false "No matches" during the debounce.
- 305 src/app/food/new-recipe.tsx: a ref stops a double "Add to recipe".
- 307 photo-capture.tsx and barcode-scan.tsx: Close and Not now use closeOrFallback('/(tabs)/food').
- 309 label-scan.tsx: the same Close and Not now fix.
- 311 src/app/ai-query.tsx: the consent push goes through pushOnce.

Last full checkpoint (between rounds 302 and 305): tsc 0 errors; Jest 690 suites and 5,842 tests passing.

Decisions
- Use closeOrFallback for any close or back on a screen that can open with nothing behind it.
- Use pushOnce for pushes.
- Fix only on the screen; shared helpers stay unchanged.
- One-tap adds in Food search and My dishes may log repeatedly, by design.

For Isa
- App-wide double back: closeOrFallback, Button and Pressable have no guard. Isa asked to keep it parked.
- label-scan.tsx:150 calls router.back() after a 402, alongside the paywall.
- aiBrain.ts:231: the 403 consent push uses unguarded navigate.
- Saved meals have no servings choice.
- Add custom food always logs 100 g (existing owner check).
- The Privacy AI switch behaviour on a failed read is still open.

Gotchas
- Use Node 22 (nvm use 22) and TZ=Australia/Adelaide. Run Jest with --ci and pass file lists through xargs.
- No git commands at all; round 299 used git stash by mistake.
- allText fails on history.tsx (circular structure); use findAll.
- buttonWithTitle matches only a title prop. LoadFailedNotice's button is accessibilityLabel common.tryAgain.
- The dev build seeds today's meals into the food store. Reset byDate in tests.
- Network failures are retried with real delays. Use a 400 in tests.
- BSD sed has no \b; use perl.
- Do not touch src/components/body.
- Say "built and tested", never "verified".

Spotted, not fixed
- The week strip shows one month name for a week that spans two months.
- history.tsx day labels go stale past midnight.
- Insights shows its title only while the consent check runs.
- RecipesList and SavedMealsList duplication is parked.

Next
Soak src/app/profile/privacy.tsx (its AI switch pushes ai-consent with navigate).