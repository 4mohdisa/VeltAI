# Lume Loop Notes: Phase 4 (round 350, 9 Dec 2026)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never touch src/components/body. Never stop while any row is DIFFERENT or PARTIAL. No git commands. Prompts: max 4 numbered steps, say built and tested (never verified). Every prompt states the loop/phase4 branch rule. Go checkpoints use go test -race -count=1 ./...

## Status
BUILT: 11 (owner check pending), 14a, 36, 39 (data only), 40, 41 (owner check pending), 42.
PARTIAL: 31 (soak). Moved to body3d: 37, 38.
ROW 39 STRICT-RULE GAP: item 2 (weigh-in source) is not login, account or payment. Set to PARTIAL once the soak allows; default manual weigh-in entry.
Row 31 exit counter: 0 of 10. Round 349 was an app fix (calendar account switch, dev seed dots), which reset it. Test-only fixes do not reset it.

## Next
1. Round 350: full checkpoint (tsc, full Jest, Go race -count=1). Clean counts toward the counter.
2. Any new app bug resets the counter.
3. Row 39 item 2: PARTIAL until built (manual weigh-in default, pending Isa's pick).
4. Food Retry: calories card and meal history link stay hidden until read succeeds. Product decision for Isa. Parked.
5. Queue storage key export after the exit rule.
6. Row 41: official Strava Connect once Isa adds the file.
7. Stop only when the Row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11 (HealthKit app ID, prebuild, new dev build). ios/ is stale: npx expo prebuild --clean.
14a device: chip steps, including keyboard over the note box.
WeekStrip two-month label may wrap on a narrow phone.
Gemini live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro. Set E2E_EMAIL and dev Clerk key. Hosted migrations and web deploy to lume.fit.
Row 41: Strava zip into assets/brand/strava; WHOOP terms and logo; Apple artwork licence.
Row 39: Isa picks weigh-in source; confirm bodyProgressInputs mapping.
Goals and Food: confirm decisions.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Clerk, SDK 57, npm audit, nested screens. Streak for imports.
Ask Lume 402 false no-answer (aiBrain.ts:220-223). aiBrain 403 consent push uses plain navigate (aiBrain.ts:231). Label scan 402 router.back. App-wide double back. saveScannedItem row-ready check (scan.ts:495). Privacy AI switch on failed read. Saved meals servings choice. Unread queue. Deep links. Meal history back pill. Privacy Back with nothing behind goes home, not Profile.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose text, poweredByStrava, kJ range wording. Row 11 purpose strings en only. 14a es and fr feedback strings not required.
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; three Gemini clients; saved dish edit from stale id; queue key in 8 test files; isSessionExpired unused; expo-router mocks per file; gym strip finder in two Gym test files; internal/aiquota, energy, entitlement, subscription have no own tests.
Candidates: Goals Recommended to Custom overwrites custom targets; WeekEnergyCard i18n not reactive; launch waits 15 s on network; food pull to refresh blanks rows; WHOOP sessions have no label; gym history loads at most 200 sessions.
Other: Refused delete removes row with no message. Long-press Delete meal hard to find. New recipe Retry keeps error for 250 ms debounce. Calendar failed read drops subtitle (design). Insights has no skeleton during consent check (design).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode; macros re-split via deriveTargets (Isa to confirm). kJ kept as fractional kcal. resetGoalsToAi never zeros. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Manual entries win over Health samples. Health read off by default; steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms. Feedback: per-feature don't-ask in lume.feedbackDontAskAgain; sign-out clears it; server accepts only the 13 app feature keys. One-tap + logs 100 g per tap, by design. closeOrFallback for any close or back. pushOnce for router.push. Fix on the screen only; shared helpers stay unchanged. Held rows stay visible during a retry: skeleton only when loading and nothing held. Week chart uses weekSettled, not data length. Gym streak uses gymRead. Gym strip count hidden until gymRead. Calendar: 'held' = a read has finished, or a read landed for this account; dev seed dots do not count before that (round 349). Calendar account switch resets the read-landed flag. Jev advisory only.

## Gotchas
nvm use 22; TZ Australia/Adelaide; Jest --ci; pass file lists through xargs. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Render tests: src/__tests__/render/*.render.test.tsx. Add new hooks to src/lib/data/index.ts. Many tests mock expo-router locally: a new hook must go in each copy. BSD sed has no \b; use perl. Network failures retried with real delays: use a 400 in tests. No git commands. Food tab is src/app/(tabs)/food.tsx. To prove a test fails on old code, swap the old condition back temporarily, then restore. Re-render with a fresh element, or React skips the update. Source-text node suites pin exact lines: grep src/__tests__ for the screen file name. go test without -count=1 reuses cached results.

## Not fixed
Carbs floored at 0. Keyboard may cover feedback note box. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer version with older when joining. Week strip two-month label wrap unverified. history.tsx day labels go stale past midnight. Macros detail: if the account changed while open, week hook shows zeros, not a skeleton. Pull to refresh across midnight counts as new day's read (no test). Today's macro rows at midnight show the new day's zeros during the re-read. Real food rows already loaded on the Food tab do not show on the calendar during its first read (skeleton instead; by design, not changed).

## Loop log
310 to 341: soak fixes; checkpoints clean at 325, 330, 341.
342: Gym streak uses gymRead; render test added.
343: Gym strip hides store count until first read lands.
344: Full checkpoint started; not completed.
345: tsc and full Jest clean (707 suites, 5,879 tests). Counter 1 of 10.
346: Go race -count=1 clean, 50 packages ok. Counter 2 of 10.
347: Today macro rows hold last read across midnight. Known bug, counter unchanged.
348: Calendar re-read keeps an empty held month. New bug, counter reset to 0.
349: Calendar account-switch flag and dev seed dots (render tests added, old code failed). New bug, counter stays 0.
350: tsc --noEmit clean, exit 0.
350: Full Jest clean (--ci, Adelaide, Node 22): 710 suites, 5,886 tests, 10 snapshots.
350: Go race -count=1 clean: 50 packages ok, 0 failed, 10 with no test files, no races. Counter 1 of 10.