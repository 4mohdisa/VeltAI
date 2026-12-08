HANDOVER: loop/phase4, rounds 252 to 266 (Row 31 soak)

Rows
- No status word changed this session. Row 14a stays BUILT. Rounds 252 to 266 were added to the Row 31 notes (row line 43 of PHASE4_ROWS.md).
- Clean rounds: 252, 253, 260, 261 and 263. Bugs were fixed in 255, 256, 257, 264, 265 and 266, so the exit counter (10 clean rounds in a row) is at 0.

Fixed this session
- promptStore.ts: unknown top-level keys are dropped on load.
- settings/store.ts:
  - Sign-out now cancels an in-flight feedback launch read.
  - The don't-ask list merges with the saved list after a failed or in-flight read (unread flag, per-feature changes, one shared read).
- hooks.ts: Summary loads today's food log, not the Food tab's chosen day (hydrateTodayFoodLog).
- onboarding/paywall.tsx: Restore is disabled while submitting, completion runs once under oncePerCompletion, and Continue is disabled while restoring.
- Added property tests: throttle.property.test.ts, feedbackPromptStore.test.ts, stores.test.ts, foodStore.property.test.ts and foodStore.moves.property.test.ts. The last two share src/__tests__/helpers/foodStoreGen.ts.
- mutations.ts and foodStore.ts: duplicates merged (patchItem, recompute, formatTime).

Last full gate (checkpoint after round 261)
- tsc 0 errors, Jest 669 suites and 5,803 tests passing, lint 0 findings, Go race 50 packages ok.
- Rounds 263 to 266 ran only targeted tests.

Decisions
- canRateFeature keeps both the 30-day and 24-hour limits. Whether Settings ratings share the chip's daily limit is Isa's call.
- Nutrition's "Meals today" follows the Food tab's day; this is pinned as test.failing for Isa.
- The don't-ask list lost its edit count, because the merge replaces it. The switch keeps its count.
- Seeded tests use pickFrom from src/__tests__/helpers/seededPick.ts. fast-check is not used.

Waiting on Isa
- Goals "Add measurements" opens onboarding Measurements. Its Back goes to onboarding Preview and its Continue runs the whole onboarding flow.
- Analytics from users without a subscription get a 402, and the app deletes the batch. The funnel events are lost.
- The four items from the earlier handover: round 245 test edits, reason wording, paywall and trial allowlist, feedback retention.

Gotchas
- Use Node 22, TZ=Australia/Adelaide, xargs for Jest lists in zsh, and never pgrep -fl.
- Never run Prettier on whole files; it rewrites files in a style the repo doesn't use.
- Two tests regex-match the useDashboard source text (summaryNoFabrication, hydrationErrorScreens).
- The loop script edits the loop/ files. The simulator can't sign in.

Spotted, not fixed
- Goals: switching back to Custom resets the custom targets (goals.tsx:450).
- Launch: the launch screen waits on the network for users already onboarded.
- History: history.tsx:100 uses back() with no fallback.
- Saved dishes: an edit from a stale id is dropped (mutations.ts:897).
- WeekEnergyCard ignores a language change.
- Delete: a refused delete comes back with no message.
- Settings: a failed don't-ask write has no retry.
- Duplicates:
  - wholeNumber in three files
  - the new-day effect in five screens
  - RecipesList and SavedMealsList
  - Restore logic in three screens
  - pound-to-kilogram factor (0.453592 vs 0.45359237)
  - three Gemini clients

Next
- Round 267: property tests on the offline queue's replay and discard paths.