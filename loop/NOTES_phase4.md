# Lume Loop Notes: Phase 4 (round 345, 9 Dec 2026)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never touch src/components/body. Never stop while any row is DIFFERENT or PARTIAL. No git commands. Prompts: max 5 numbered steps, say built and tested (never verified). Every prompt states the loop/phase4 branch rule.

## Status
BUILT: 11 (owner check pending), 14a, 36, 39 (data only), 40, 41 (owner check pending), 42.
PARTIAL: 31 (soak). Moved to body3d: 37, 38.
Row 31 exit counter: 0 of 10. Test-only fixes do not reset it. Any new app bug does.

## Next
1. Round 345: checkpoint, tsc and full app Jest, no file changes. Open. Clean result counts 1 toward the exit rule.
2. Go race checkpoint (go test -race ./...) in its own round.
3. Midnight: Today tab macro rows show the new day's store during re-read. Open.
4. Food Retry: calories card and meal history link stay hidden until read succeeds. Product decision for Isa. Parked.
5. Any new app bug resets the counter.
6. Queue storage key export after the exit rule.
7. Row 39 item 2 after Isa picks a weigh-in source. Row 41: official Strava Connect once Isa adds the file.
8. Stop only when the Row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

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
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; three Gemini clients; saved dish edit from stale id; queue key in 8 test files; isSessionExpired unused; expo-router mocks per file.
Candidates: Goals Recommended to Custom overwrites custom targets; WeekEnergyCard i18n not reactive; launch waits 15 s on network; food pull to refresh blanks rows; WHOOP sessions have no label; gym history loads at most 200 sessions.
Other: Refused delete removes row with no message. Long-press Delete meal hard to find. New recipe Retry keeps error for 250 ms debounce. Calendar failed read drops subtitle (design). Insights has no skeleton during consent check (design).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode; macros re-split via deriveTargets (Isa to confirm). kJ kept as fractional kcal. resetGoalsToAi never zeros. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Manual entries win over Health samples. Health read off by default; steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms. Feedback: per-feature don't-ask in lume.feedbackDontAskAgain; sign-out clears it; server accepts only the 13 app feature keys. One-tap + logs 100 g per tap, by design. closeOrFallback for any close or back on a screen that can open with nothing behind it. pushOnce for router.push. Fix on the screen only; shared helpers stay unchanged. Held rows stay visible during a retry: skeleton only when loading and nothing held. Week chart uses weekSettled, not data length. Gym streak uses gymRead. Gym strip count hidden until gymRead. Jev advisory only.
Round 345: checkpoint split. tsc and Jest this round; Go race next round. Prompt 8 steps was rejected; now 4.

## Gotchas
nvm use 22; TZ Australia/Adelaide; Jest --ci; pass file lists through xargs. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Render tests: src/__tests__/render/*.render.test.tsx. Add new hooks to src/lib/data/index.ts. Many tests mock expo-router locally: a new hook must go in each copy. BSD sed has no \b; use perl. allText fails on history.tsx; use findAll and assert length > 0. Network failures retried with real delays: use a 400 in tests. No git commands. Food tab is src/app/(tabs)/food.tsx. To prove a test fails on old code, swap the old condition back temporarily, then restore. Re-render with a fresh element, or React skips the update. Run node source-text suites that name a changed screen file too.

## Not fixed
Carbs floored at 0. Keyboard may cover feedback note box. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer version with older when joining. Week strip two-month label wrap unverified. history.tsx day labels go stale past midnight. Macros detail: if the account changed while open, week hook shows zeros, not a skeleton (sign-out leaves the screen, so unlikely).

## Loop log
310 to 341: soak fixes; checkpoints clean at 325, 330, 341.
342: Gym streak uses gymRead; render test added, failed on old code.
343: Gym strip hides store count until first read lands; test added (failed on old code). Subset tests only.
344: Full checkpoint started (tsc, full Jest, Go race). Full run not completed; 8-step prompt rejected by loop.
345: Checkpoint re-issued as tsc and full app Jest only, no file changes. Go race still open.