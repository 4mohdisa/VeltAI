# Soak read list: Phase 4 (Row 31)

Files under src/app, src/lib and src/components read in full in the soak hunt, in the sorted order they were picked.

- src/app/(tabs)/_layout.tsx
- src/app/(tabs)/food.tsx: BUG FOUND (round 542). The calories card showed 0g fibre when no logged food carried a fibre figure; it now shows a dash, as Summary and Nutrition do.
- src/app/(tabs)/gym.tsx: CLEAN (round 543). The streak, month count and freezes show no number until their reads land, month paging stops at this month, and every push goes through pushOnce.
- src/app/(tabs)/index.tsx (CLEAN, round 544)
- src/app/+native-intent.tsx: BUG FOUND (round 545). A link into the running app opened onboarding Done (signed in or out) and the paywall while signed out, past the resume rules; those links now go to the launch gate.
- src/app/_layout.tsx: CLEAN (round 546). Clerk gates the first render, a missing config shows a named error screen, foregrounding re-syncs and follows the date, and ClerkBridge sets the queue account synchronously, so +native-intent sees a signed-in user at once.
- src/app/ai-consent.tsx round 548: CLEAN
- src/app/ai-query.tsx round 549: BUG A Pro refusal (402) cleared the typed question and showed "Lume had no answer"; the question now returns to the input over the empty prompt.
- src/app/dashboard/nutrition.tsx round 551 (2026-12-11): clean. Next: src/app/dashboard/plan.tsx
- src/app/dashboard/plan.tsx round 552 (2026-12-11): clean
- src/app/dashboard/training.tsx round 553 (2026-12-11): bug fixed: a session logged from the empty state left "No sessions" on screen on return; the range is now read again when the stored sessions change.
- src/app/dashboard/week.tsx round 554 (2026-12-11): clean. Server days only, unknown burn and net show a dash or a gap, Retry hides while reading, and the midnight and failed-week cases are handled.
- src/app/energy.tsx round 555 (2026-12-11): clean. Server days only, unknown burn and net show a gap or are left out, Retry hides while reading, midnight and failed-week cases are handled, and the empty state is unreachable on a good read (the server always sends 7 days a window).
- src/app/food/add.tsx round 556: clean, a static chooser with no reads or figures; every tile is labelled and the slot is encoded and forwarded.
- src/app/food/barcode-scan.tsx round 557: clean, one lookup per detect, found, not-found and failed each have a state, and a late answer after leaving or an account change opens nothing.
- src/app/food/calendar.tsx round 560: clean, no bugs found (day grid and month paging local-date based, dots from server days plus own rows so a log or delete shows at once, error, retry and loading states held per account); no tests run, tsc only.
- src/app/food/custom-food.tsx round 561: clean, number parsing (comma decimal, blank, 0, negative, huge, non-ASCII digits rejected), entry limit before save, double tap ref guard, synchronous save then close, all strings in en.
- src/app/food/detail.tsx round 562: clean. Checked all five subject modes, unknown figures (dash, Save off), barcode found, not found, failed and Retry, deleted row at open, double tap refs on log, edit, delete and dish save, session and mount guards on the async dish save, and en strings; no tests run.
- src/app/food/history.tsx round 563: clean. Checked the seven local days (local-date, re-read at midnight), all-or-nothing day totals, gym ticks matched on ISO date from the API, loading, error, retry, failed-refresh notice and empty states, row taps, session-keyed reads on account change, and en strings; tests not run: clean no-change hunt.
- src/app/food/label-scan.tsx round 564: clean. Checked consent before capture, capture and Save double-tap refs, still-here guards on consent, photo and read, 402, daily limit and failed-read paths (empty review), per-serving prefill with unread figures blank, Save blocked on blank figures and zero serving size, fibre left out when blank, entry limits, failed save keeps the form, session check on the reply, en strings; no tests (clean round).
- src/app/food/meals.tsx round 565: clean. A thin shell: one mount event (name only), My Meals and Recipes segments, the + and the Recipes empty-state action share one push-once guard that re-arms on focus, en keys all present; the lists' reads belong to SavedMealsList and RecipesList (read in their own rounds). No spinner here: the no-Close reading spinner is in label-scan.tsx and is recorded as already parked (same as the barcode overlay item); no tests (clean round).
- Checkpoint round 566: tsc 0 errors; Jest 747 of 747 suites, 6,155 of 6,155 tests; Go 50 packages ok, 0 failed (local test database). All green, no code change, soak counter stays at 10 of 10.
- src/app/food/new-recipe.tsx round 586: gap found and fixed. Name, servings, ingredient list, search text and the open grams step all survived a sign out or a switch of account, so Save Recipe could send account A's draft as account B. The screen is now a wrapper keyed on useSyncExternalStore(subscribe, queueSession) (inline, as history.tsx), so the form starts afresh. In recipeCreate.render.test.tsx, the test that pinned the old 'Save Recipe ready again' step now asserts an empty form, Save off and no second create; it fails without the key. tsc 0 errors; recipeCreate 7 of 7 passed.
