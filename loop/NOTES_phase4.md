# Lume Loop Notes: Phase 4 (round 352, 9 Dec 2026)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never touch src/components/body. Never stop while any row is DIFFERENT or PARTIAL. No git commands. Prompts: max 4 numbered steps, say built and tested (never verified). Go checkpoints use go test -race -count=1 ./...

## Status
BUILT: 11 (owner check pending), 14a, 36, 39 (owner check pending), 40, 41 (owner check pending), 42.
PARTIAL: 31 (soak, counter 0 of 10).
Moved to body3d: 37, 38.

## Next
1. Any new app bug resets the soak counter. Test-only fixes do not.
2. Soak sweep on screens not yet covered (dashboard screens next), checkpoint every few rounds.
3. Queue storage key export after the exit rule.
4. Row 41: official Strava Connect once Isa adds the file.
5. Stop only when the Row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11 (HealthKit app ID, prebuild, new dev build). ios/ is stale: npx expo prebuild --clean.
14a device: chip steps, including keyboard over the note box.
WeekStrip two-month label may wrap on a narrow phone.
Gemini live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro. Set E2E_EMAIL and dev Clerk key. Hosted migrations and web deploy to lume.fit.
Row 41: Strava zip into assets/brand/strava; WHOOP terms and logo; Apple artwork licence.
Row 39: manual entry (Log weight on Goals) is the default weigh-in source; Isa to confirm, and to confirm the bodyProgressInputs mapping.
Goals and Food: confirm decisions.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Clerk, SDK 57, npm audit, nested screens. Streak for imports.
Ask Lume 402 false no-answer (aiBrain.ts:220-223). aiBrain 403 consent push uses plain navigate (aiBrain.ts:231). Label scan 402 router.back. App-wide double back. saveScannedItem row-ready check (scan.ts:495). Privacy AI switch on failed read. Saved meals servings choice. Unread queue. Deep links. Meal history back pill. Privacy Back with nothing behind goes home, not Profile.
Food tab Retry: calories card and meal history link stay hidden until a read succeeds. Product decision for Isa. Parked.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose text, poweredByStrava, kJ range wording. Row 11 purpose strings en only. 14a es and fr feedback strings not required.
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; three Gemini clients; saved dish edit from stale id; queue key in 8 test files; isSessionExpired unused; expo-router mocks per file; gym strip finder in two Gym test files; internal/aiquota, energy, entitlement, subscription have no own tests.
Candidates: Goals Recommended to Custom overwrites custom targets; WeekEnergyCard i18n not reactive; launch waits 15 s on network; food pull to refresh blanks rows; WHOOP sessions have no label; gym history loads at most 200 sessions.
Other: Refused delete removes row with no message. Long-press Delete meal hard to find. New recipe Retry keeps error for 250 ms debounce. Calendar failed read drops subtitle (design). Insights has no skeleton during consent check (design).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode; macros re-split via deriveTargets (Isa to confirm). kJ kept as fractional kcal. resetGoalsToAi never zeros. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Manual entries win over Health samples. Health read off by default; steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms. Feedback: per-feature don't-ask in lume.feedbackDontAskAgain; sign-out clears it; server accepts only the 13 app feature keys. One-tap + logs 100 g per tap, by design. closeOrFallback for any close or back. pushOnce for router.push. Fix on the screen only; shared helpers stay unchanged. Held rows stay visible during a retry: skeleton only when loading and nothing held. Week chart uses weekSettled. Gym streak uses gymRead. Gym strip count hidden until gymRead. Calendar 'held' = a read finished or landed for this account; dev seed dots do not count. Calendar account switch resets the read-landed flag. Row 39 weigh-in: manual entry is the source; rules live in src/lib/onboarding (shared). Jev advisory only.

## Gotchas
nvm use 22; TZ Australia/Adelaide; Jest --ci; pass file lists through xargs. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Render tests: src/__tests__/render/*.render.test.tsx. Add new hooks to src/lib/data/index.ts. Many tests mock expo-router locally: a new hook must go in each copy. BSD sed has no \b; use perl. Network failures retried with real delays: use a 400 in tests. No git commands. Food tab is src/app/(tabs)/food.tsx. To prove a test fails on old code, swap the old condition back temporarily, then restore. Re-render with a fresh element. Source-text node suites pin exact lines: grep src/__tests__ for the screen file name. go test without -count=1 reuses cached results.

## Not fixed
Carbs floored at 0. Keyboard may cover feedback note box. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer version with older when joining. Week strip two-month label wrap unverified. history.tsx day labels go stale past midnight. Macros detail: if the account changed while open, week hook shows zeros, not a skeleton. Pull to refresh across midnight counts as new day's read (no test). Real food rows already loaded on the Food tab do not show on the calendar during its first read (skeleton; by design). Training detail: a failed re-read at midnight replaces the shown sessions with the error notice (the hook empties them); at Monday midnight the training energy card shows its empty state until the new week's read lands.

## Loop log
310 to 341: soak fixes; checkpoints clean at 325, 330, 341.
342 to 344: gym streak uses gymRead; gym strip hides count until first read.
345 to 346: checkpoints clean (tsc, Jest 707 suites, Go race 50 packages).
347: Today macro rows hold last read across midnight (fixed).
348 to 349: calendar held-month and account-switch fixes (new bugs, counter reset).
350: checkpoint clean: tsc exit 0; Jest 710 suites, 5,886 tests, 10 snapshots; Go race 50 packages ok. Counter 1 of 10.
351: Row 39 weigh-in: manual entry already built; refusal tests extended. Test-only, counter unchanged.
352: Training detail (dashboard/training.tsx) showed training energy in kcal whatever the energy unit; now follows the preference (render test added, old code failed; two strings changed in en, es, fr). New bug, counter reset to 0 of 10.