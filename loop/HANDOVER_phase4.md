HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt)

Status: Row 31 is still open. This session worked only on Row 31 bug-hunt rounds 1031 to 1045, and no other row was finished. I didn't read PHASE4_ROWS.md, so check the row statuses there. Last full checkpoint (round 1042): tsc 0 errors, Jest 487 suites and 4,448 tests passing. Nothing is in progress; every fix below has a passing regression test.

Fixes made (screen files plus tests in src/__tests__/render/):
- src/lib/units.ts: rounding no longer overflows to Infinity for huge values (unitsEdges.properties.test.ts).
- food/custom-food.tsx and food/detail.tsx: a second tap on save is ignored (one-time ref guard).
- These screens now start fresh when another account signs in. Each one's body is keyed by queueSession: gym/session.tsx, gym/new-template.tsx, gym/schedule.tsx, gym/log-session.tsx.
- gym/session.tsx and gym/schedule.tsx also pass `session` into the keyed body and return early after an await if queueSession() has changed.
- Property tests: units.properties.test.ts.

Decisions and why:
- Same-frame double taps use local refs, not useSendOnce, because shared helpers need Isa's OK.
- Account-switch fixes copy the existing keyed-body pattern (see profile/preferences.tsx). No new helper.
- nutritionMealsToday.render.test.tsx is a test.failing on purpose. It records the open Nutrition day question and flips once Isa decides.

Waiting on Isa:
1. Nutrition's "Meals today" list follows the Food tab's picked day, but its ring always shows today (dashboard/nutrition.tsx:73). nutritionMidnight.render.test.tsx expects the current behaviour.
2. src/lib/data/mutations.ts:567: an edit refused without a retry (400/403) shows no message and leaves the edited values in the day.

Problems spotted, not fixed:
- gym/new-template.tsx: a save failing after a direct account switch shows its toast to the new account. The schedule.tsx session-prop guard would fix it.
- food/detail.tsx: "Save to dishes" adds a duplicate on every tap. draft() rounds grams and calories to whole numbers.
- Unicode-digit input shows "NaN"; MAX_VALUE in lb or kJ shows "∞".
- custom-food.tsx: a comma is read only as a decimal point, so "1,234" becomes 1.234. Calories are always in kcal.
- Dev builds show seed meals after a store reset.

Gotchas:
- The React Compiler is on (app.json:167). A keyed body is cached, so a test that changes a plain mock and calls tree.update won't re-render it. Make the mock subscribe through useSyncExternalStore, as gymLogSheetGuard.render.test.tsx now does.
- Variables used inside a jest.mock factory must start with "mock".
- Use Node 22 at ~/.nvm/versions/node/v22.23.5/bin and perl alarm for timeouts. Run Jest with --ci, never -u.
- npm run verify needs LUME_TEST_DATABASE_URL pointing at lume_test_local on localhost. TestPG: 2,036 ran, 0 skipped.
- Never port 8081; never es or fr files; no git commands.

Next: add the session guard to new-template.tsx's failed-save toast, then run a checkpoint.