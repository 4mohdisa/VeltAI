# Lume Loop Notes: Phase 4 (round 392)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never touch src/components/body or body3d work. Never stop while any row is DIFFERENT or PARTIAL. No git commands by the manager.

## Status
BUILT: 2e (owner confirm pending), 11 (owner check pending), 14a, 36 (device look pending), 39 (owner check pending), 40, 41 (owner check pending), 42.
Moved to body3d: 37, 38.
PARTIAL: 31 soak. Counter 0 of 10. Round 391 found a bug (subscription.tsx restore and purchase now re-read the server record), so the counter reset to 0.
Last full checkpoint 389: tsc 0 errors; Jest 726 suites, 5,945 tests; Go race 50 packages ok (run 377). Round 392 is a checkpoint because gates have not run since the 391 fix.

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11 (HealthKit app ID, prebuild, new dev build). ios/ is stale: npx expo prebuild --clean.
Row 36: clay cards larger on device; Cuisines sheet may not scroll on a small phone.
14a device: chip steps, keyboard over note box, WeekStrip two-month label wrap.
Gemini live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro. Set E2E_EMAIL and dev Clerk key. Hosted migrations and web deploy to lume.fit.
Row 41: Strava zip into assets/brand/strava; WHOOP terms and logo; Apple artwork licence.
Row 39: manual entry is default weigh-in source; Isa to confirm bodyProgressInputs mapping.
Goals: confirm Recommended-to-Custom keeps numbers, macros re-split, saving goal mode (2e).
es and fr still English (fallback): Week chart title, VoiceOver summary, Daily net day labels.

## Blocked on Isa (do not retry)
Scan calibration (backend, 380): topCorrectedFoods can list a food under both eat more and eat less; % of scans can pass 100%.
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Clerk, SDK 57, npm audit, nested screens. Streak for imports.
Ask Lume 402 false no-answer. aiBrain 403 consent push. Label scan 402 router.back. App-wide double back. saveScannedItem row-ready check. Privacy AI switch on failed read. Saved meals servings choice. Unread queue. Deep links. Meal history back pill. Privacy Back with nothing behind goes home.
Food tab Retry: calories card and meal history link stay hidden until a read succeeds (product decision).
Shared useEnergyRange: missing-week check (decision for Isa).
Row 42: sex and target weight on press-to-reveal path; add to disabled rule only if Isa asks.
Sex and target weight joining the onboarding Continue gate: Isa to decide.
Row 31 nutrition bug 3: failed first read with nothing stored shows 0 and No meals logged today. Isa to choose.
Week chart stacking: carbs includes fibre for USDA rows, not Open Food Facts or label rows. Data decision from Isa.
Subscription (391, needs shared hook change): Try again shows no loading sign when a server record is held; a failed store read looks like Not subscribed; server can lag the store after restore or purchase.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose text, poweredByStrava, kJ wording, dashboard kilojoule strings. 14a es/fr feedback strings not required.
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; three Gemini clients; queue key in 8 test files; isSessionExpired unused; expo-router mocks per file; cuisine.tsx keeps its own image map.
Queue __resetForTests clears session helper subscribers too.
Candidates: WeekEnergyCard i18n not reactive; launch waits 15 s on network; food pull to refresh blanks rows; WHOOP sessions have no label; gym history loads at most 200 sessions.
Other: refused delete removes row with no message; long-press Delete meal hard to find; recipe Retry keeps error 250 ms; calendar failed read drops subtitle; Insights no skeleton during consent check; exercise-progress history skeleton waits on library read; muscles card vanishes with no notice when library read fails.
plan.tsx: Synced N min ago does not update while open; disconnect has no confirmation (product choice).
Connected apps: provider buttons stay active during a retry read.
Exercise-progress: two issues from earlier hunt (not fixed).
Week footnote tie-break gives earlier macro the extra point.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode; macros re-split via deriveTargets. customGoalsSet keeps user-set custom targets through a look at Recommended. Reset and sign-out clear it. kJ kept as fractional kcal. resetGoalsToAi never zeros.
Custom goals saved per account (lume.customGoals.<account id>, secureStore) with goal mode. Restored in session.ts; cleared on sign-out, expired session, account switch and Reset.
Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets.
Legal links open lume.fit. Manual entries win over Health samples. Health read off by default; steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms.
Feedback: per-feature don't-ask in lume.feedbackDontAskAgain; sign-out clears it; server accepts only the 13 app feature keys.
One-tap + logs 100 g per tap. closeOrFallback for any close or back. pushOnce for router.push. Fix on the screen only; shared helpers unchanged.
Held rows stay visible during retry; skeleton only when loading and nothing held. Week chart uses weekSettled. Gym streak uses gymRead. Calendar held = read landed for this account.
Today gymRead and foodRead reset on account change; heldFood not reset (regression test kept).
Row 36: re-export from originals; originals kept in /tmp so the asset size test passes.
Week footnote rounding: largest remainder, sums to 100 (388).
391: a new bug resets the soak counter to 0 (exit rule: 10 rounds in a row with no new bug).
391: subscription.tsx fixed on the screen only: restore and purchase re-read server record and store.
392: full checkpoint before account.tsx hunt. Jev suggested run 50 percent; advisory, kept for the gate reason.
Jev advisory only. Row 31 stays PARTIAL.

## Gotchas
nvm use 22; TZ Australia/Adelaide; Jest --ci after --selectProjects; pass file lists through xargs. Jest projects: node and render. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify.
Render tests: src/__tests__/render/*.render.test.tsx. New hooks go in src/lib/data/index.ts.
Source-text suites pin exact lines: grep src/__tests__ for the file name. go test without -count=1 reuses cache.
To prove a test fails on old code, swap the old condition back temporarily, then restore. New en-only key goes on ENGLISH_ONLY. allText throws on Today; use findAll.
Mocked fetch that never settles triggers the Jest worker exit warning. __resetForTests clears all subscribers.

## Not fixed
Carbs floored at 0. Keyboard may cover feedback note box. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer version with older when joining.
Macros detail: account changed while open shows zeros, not skeleton. Training detail: failed re-read at midnight replaces sessions with error. Today: last good energy figures shown after a failed refresh with no sign it failed.
Net uses plain hyphen; VoiceOver may not say minus (blocked). If Week, Energy or Training read never settles, no Retry. Worker exit warning recurs in the 77-suite goals set (untraced).

## Loop log
342-375: gym streak, strip, held-row sweep, calendar fixes, Goals fix, Row 42 built, Row 36 Cuisines sheet and clay re-export, custom goal persistence.
377: full checkpoint clean. 378, 379: bug hunts, no new bug. 380: scan-calibration bugs (Blocked on Isa). 381-382: Row 42 measurement follow-up. 383: Connected apps fix. 384-385: dashboard and plan.tsx hunt; integrations Retry fix. 386: nutrition.tsx hunt, two Retry fixes; first-read-fail case to Isa. 387: week chart fibre stacking parked. 388: footnote rounding fix. 389: full checkpoint clean. 390: subscription.tsx hunt chosen.
391: subscription.tsx bug fixed (restore and purchase re-read server record); counter reset to 0; three shared-hook issues to Blocked on Isa.
392: full checkpoint (tsc, Jest, Go race), read only. Next: account.tsx bug hunt at round 393 (soak 1 of 10 when it reports clean).