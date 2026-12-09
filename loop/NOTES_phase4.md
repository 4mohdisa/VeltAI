# Lume Loop Notes: Phase 4 (round 369, 9 Dec 2026)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never touch src/components/body. Never stop while any row is DIFFERENT or PARTIAL. No git commands. Prompts: max 4 numbered steps, say built and tested (never verified), name the branch in every prompt.

## Status
BUILT: 11 (owner check pending), 14a, 39 (owner check pending), 40, 41 (owner check pending).
NOT DONE, checked in the code by Claude for Isa on 10 Dec (do these BEFORE any more soak rounds):
- Row 42: src/app/onboarding/measurements.tsx line ~210 still says "Continue is never disabled". Isa's 7 Dec decision overrides the 2026-08-08 one: disable Continue until age, height and current weight are valid AND show the inline hint naming what is missing, so it is never a silent disabled button. Update the tests. Then set row 42 BUILT in PHASE4_ROWS.md.
- Row 36: src/components/onboarding/cuisines.ts still has the emoji field (including the flag). Point Settings > Cuisines at the same clay images as onboarding, delete the emoji field, and confirm the 20 onboarding PNGs have their transparent edges trimmed (report the before and after pixel bounds). Then set row 36 BUILT in PHASE4_ROWS.md.
PARTIAL: 31 (soak). Counter 1 of 10 (round 368 test only, passed). Any new app bug resets it. Clean checkpoints and passing test-only rounds add 1.
Moved to body3d: 37, 38.

## Next
1. Round 369: Goals Recommended to Custom overwrite: check for data loss, fix with a test only if clear.
2. Midnight Energy balance card on Today: only if small.
3. Queue storage key export after the exit rule.
4. Row 41: official Strava Connect once Isa adds the file.
5. Stop only when the Row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11 (HealthKit app ID, prebuild, new dev build). ios/ is stale: npx expo prebuild --clean.
14a device: chip steps, including keyboard over the note box. WeekStrip two-month label may wrap on a narrow phone.
Gemini live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro. Set E2E_EMAIL and dev Clerk key. Hosted migrations and web deploy to lume.fit.
Row 41: Strava zip into assets/brand/strava; WHOOP terms and logo; Apple artwork licence.
Row 39: manual entry is default weigh-in source; Isa to confirm, and confirm bodyProgressInputs mapping.
Goals and Food: confirm decisions.
es and fr still English (fallback): Week chart title, VoiceOver summary, Daily net day labels.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign (includes Daily net hyphen), unknown units, whole-gram chips. Clerk, SDK 57, npm audit, nested screens. Streak for imports.
Ask Lume 402 false no-answer (aiBrain.ts:220-223). aiBrain 403 consent push uses plain navigate (aiBrain.ts:231). Label scan 402 router.back. App-wide double back. saveScannedItem row-ready check (scan.ts:495). Privacy AI switch on failed read. Saved meals servings choice. Unread queue. Deep links. Meal history back pill. Privacy Back with nothing behind goes home.
Food tab Retry: calories card and meal history link stay hidden until a read succeeds. Product decision.
Shared useEnergyRange: missing-week check sits on Week, Energy and Training. Moving it into the hook fixes the cause once. Decision for Isa.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose text, poweredByStrava, kJ range wording, dashboard.weekKilojoulesEatenSummary, dashboard.kilojoulesEaten. Row 11 purpose strings en only. 14a es/fr feedback strings not required. Training attributed line in es/fr needs a native check.
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; three Gemini clients; saved dish edit from stale id; queue key in 8 test files; isSessionExpired unused; expo-router mocks per file; gym strip finder in two Gym test files; internal/aiquota, energy, entitlement, subscription lack own tests.
Candidates: Goals Recommended to Custom overwrites custom targets; WeekEnergyCard i18n not reactive; launch waits 15 s on network; food pull to refresh blanks rows; WHOOP sessions have no label; gym history loads at most 200 sessions.
Other: refused delete removes row with no message; long-press Delete meal hard to find; recipe Retry keeps error for 250 ms; calendar failed read drops subtitle; Insights no skeleton during consent check.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode; macros re-split via deriveTargets (Isa to confirm). kJ kept as fractional kcal. resetGoalsToAi never zeros. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Manual entries win over Health samples. Health read off by default; steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms. Feedback: per-feature don't-ask in lume.feedbackDontAskAgain; sign-out clears it; server accepts only the 13 app feature keys. One-tap + logs 100 g per tap, by design. closeOrFallback for any close or back. pushOnce for router.push. Fix on the screen only; shared helpers stay unchanged. Held rows stay visible during a retry; skeleton only when loading and nothing held. Today energy cards use the same held rule. Week chart uses weekSettled. Gym streak uses gymRead. Calendar 'held' = a read landed for this account; dev seed dots do not count. Training energy follows the energy unit. Row 39 weigh-in: manual entry is the source; rules in src/lib/onboarding. Week chart title, VoiceOver summary and Daily net day labels follow the energy unit (en only for kJ strings). Back from 7+ days away: skeleton over stale held days on Week, Energy and Training. Today gymRead and foodRead reset on account change (round 367). Today heldFood NOT reset on account change: round 368 test passes on current code, no test shows a need; test kept as regression guard. Jev advisory only. Worker exit warning: fixed by letting test fetch promises settle (round 366); 38 other render suites use never-settling promises, watch for it.

## Gotchas
nvm use 22; TZ Australia/Adelaide; Jest --ci; pass file lists through xargs. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Render tests: src/__tests__/render/*.render.test.tsx. Add new hooks to src/lib/data/index.ts. Many tests mock expo-router locally: a new hook must go in each copy. BSD sed has no \b; use perl. Source-text node suites pin exact lines: grep src/__tests__ for the screen file name. Re-render with a fresh element. go test without -count=1 reuses cached results. To prove a test fails on old code, swap the old condition back temporarily, then restore. Locale parity: a new en-only key goes on ENGLISH_ONLY in src/__tests__/localeParity.test.ts. allText throws on the Today screen; use findAll on children. The Week day button finder must exclude the In & out and Net switch. Mocked fetch that never settles under real timers triggers the Jest worker exit warning.

## Not fixed
Carbs floored at 0. Keyboard may cover feedback note box. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer version with older when joining. Week strip two-month label wrap unverified. history.tsx day labels go stale past midnight. Macros detail: if account changed while open, week hook shows zeros, not skeleton. Pull to refresh across midnight counts new day's read (no test). Training detail: failed re-read at midnight replaces shown sessions with error notice; at Monday midnight training energy shows empty state until new week's read lands. Today: if a same-day refresh fails and the screen stays open past midnight, failure text shows briefly before the new skeleton. Today Energy balance card shows 'No energy data for today' just after midnight until the new day's read lands. Today showing last good energy figures after a failed refresh with no sign it failed. Net uses a plain hyphen; VoiceOver may not say minus (blocked). If Week, Energy or Training new read never settles, they stay on skeleton with no Retry.

## Loop log
342-349: gym streak and strip fixes, held-row sweep, calendar fixes.
350, 358, 360, 363: checkpoints clean (tsc 0; Jest 710-717 suites, 5,886-5,905 tests; Go race 50 packages ok).
351-357: refusal tests, Training energy follows unit, Training, This week detail, Energy, Today energy cards fixed on screen.
359, 361, 362: Week chart title and VoiceOver kJ summary (en only), Daily net day labels.
364: Week, Energy and Training skeleton over stale held days after 7+ days away. Counter reset.
365: Today failed refresh keeps held energy cards. Counter reset to 0 of 10.
366: full checkpoint clean (tsc 0; Jest 719 suites, 5,911 tests; Go race 50 ok). Open handle fixed in two render tests. Counter 1 of 10.
367: Today gymRead and foodRead reset on account change, with render test. Counter reset to 0 of 10.
368: Today heldFood account-change test added, passes on current code, no app change. Counter 1 of 10.
369: Goals Recommended to Custom overwrite check (in progress).