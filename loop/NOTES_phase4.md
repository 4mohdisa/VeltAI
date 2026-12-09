# Lume Loop Notes: Phase 4 (round 385, 10 Dec 2026)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never touch src/components/body or body3d work. Never stop while any row is DIFFERENT or PARTIAL. No git commands. Loop limit: prompts have max 5 numbered steps.

## Status
BUILT: 11 (owner check pending), 14a, 36 (device look pending), 39 (owner check pending), 40, 41 (owner check pending), 42, 2e (owner confirm pending on saving goal mode).
Moved to body3d: 37, 38.
PARTIAL: 31 soak. Counter 0 of 10 (reset at 383). Last full checkpoint 377: tsc 0; Jest 722 suites, 5,934 tests; Go race 50 packages ok.
Open: Row 31 bug hunt on dashboard/plan.tsx Retry state (round 385).

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11 (HealthKit app ID, prebuild, new dev build). ios/ is stale: npx expo prebuild --clean.
Row 36: clay cards draw 20 to 60 percent larger; Settings Cuisines sheet may not scroll on a small phone.
14a device: chip steps, keyboard over note box. WeekStrip two-month label may wrap on a narrow phone.
Gemini live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro. Set E2E_EMAIL and dev Clerk key. Hosted migrations and web deploy to lume.fit.
Row 41: Strava zip into assets/brand/strava; WHOOP terms and logo; Apple artwork licence.
Row 39: manual entry is default weigh-in source; Isa to confirm bodyProgressInputs mapping.
Goals: confirm Recommended-to-Custom keeps typed numbers; confirm macros re-split via deriveTargets; confirm saving goal mode with numbers (2e).
es and fr still English (fallback): Week chart title, VoiceOver summary, Daily net day labels.

## Blocked on Isa (do not retry)
Scan calibration (backend, round 380): (1) topCorrectedFoods can list one food under both eat more and eat less when under 6 foods are corrected. Fix: HAVING avg > 0 for under, < 0 for over; update correction_test.go:105-109, learning_store_pg_test.go:126-130, scan_test.go:276; check internal/ai/compute.go. (2) % of scans can pass 100%. Fix: count distinct corrected sessions in the same 90 days, or relabel.
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign (incl. Daily net hyphen), unknown units (also kg-only exercise weights), whole-gram chips. Clerk, SDK 57, npm audit, nested screens. Streak for imports.
Ask Lume 402 false no-answer. aiBrain 403 consent push plain navigate. Label scan 402 router.back. App-wide double back. saveScannedItem row-ready check. Privacy AI switch on failed read. Saved meals servings choice. Unread queue. Deep links. Meal history back pill. Privacy Back with nothing behind goes home.
Food tab Retry: calories card and meal history link stay hidden until a read succeeds (product decision).
Shared useEnergyRange: missing-week check on Week, Energy, Training (decision for Isa).
Row 42: sex and target weight on press-to-reveal path; add to disabled rule only if Isa asks.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose text, poweredByStrava, kJ range wording, dashboard kilojoule strings. Row 11 purpose strings en only. 14a es/fr feedback strings not required.
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; three Gemini clients; saved dish edit from stale id; queue key in 8 test files; isSessionExpired unused; expo-router mocks per file; gym strip finder in two test files; internal/aiquota, energy, entitlement, subscription lack own tests. cuisine.tsx keeps its own copy of eight image paths; read from shared data and use OptionCard.
Queue __resetForTests clears session helper subscribers too.
Candidates: WeekEnergyCard i18n not reactive; launch waits 15 s on network; food pull to refresh blanks rows; WHOOP sessions have no label; gym history loads at most 200 sessions.
Other: refused delete removes row with no message; long-press Delete meal hard to find; recipe Retry keeps error 250 ms; calendar failed read drops subtitle; Insights no skeleton during consent check. exercise-progress: history card skeleton waits on exercise library read even when progress arrived; muscles card vanishes with no notice when library read fails.
plan.tsx: 'Synced N min ago' does not update while open; disconnect has no confirmation (product choice).
Connected apps: after a successful connect then a failed re-read, the new provider shows not connected under the notice until Retry works (needs list; Isa to confirm).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode; macros re-split via deriveTargets. customGoalsSet keeps user-set custom targets through a look at Recommended. Reset to recommended and sign-out clear it. kJ kept as fractional kcal. resetGoalsToAi never zeros.
Custom goals saved per account (lume.customGoals.<account id>, secureStore) with goal mode. Restored at sign-in; cleared on sign-out, expired session, account switch and Reset.
Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets.
Legal links open lume.fit. Manual entries win over Health samples. Health read off by default; steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms.
Feedback: per-feature don't-ask in lume.feedbackDontAskAgain; sign-out clears it; server accepts only the 13 app feature keys.
One-tap + logs 100 g per tap. closeOrFallback for any close or back. pushOnce for router.push. Fix on the screen only; shared helpers unchanged.
Held rows stay visible during retry; skeleton only when loading and nothing held. Week chart uses weekSettled. Gym streak uses gymRead. Calendar 'held' = read landed for this account.
Training energy follows the energy unit. Week, Energy, Training show skeleton over stale held days after 7+ days away.
Today gymRead and foodRead reset on account change; heldFood not reset (regression test kept).
Row 36: re-export from originals; originals kept in /tmp (re-downloadable from MANIFEST.json) so the asset size test passes.
382: older measurement tests type valid figures before pressing Continue; test-only change.
383: Connected apps: failed re-read keeps held connections; disconnect drops that provider. Render project only.
385: plan.tsx Retry loading state and held connections; 'Synced' and disconnect parked.
Jev advisory only. Row 31 stays PARTIAL.

## Gotchas
nvm use 22; TZ Australia/Adelaide; Jest --ci; pass file lists through xargs. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify.
Render tests: src/__tests__/render/*.render.test.tsx. New hooks go in src/lib/data/index.ts; many tests mock expo-router locally, so add the hook to each copy.
BSD sed has no \b; use perl. Source-text suites pin exact lines: grep src/__tests__ for the file name. go test without -count=1 reuses cached results.
To prove a test fails on old code, swap the old condition back temporarily, then restore. New en-only key goes on ENGLISH_ONLY. allText throws on Today; use findAll.
--selectProjects swallows file paths that follow it; put --ci after it. Mocked fetch that never settles triggers the Jest worker exit warning. The queue's __resetForTests clears all subscribers, including session.ts.

## Not fixed
Carbs floored at 0. Keyboard may cover feedback note box. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer version with older when joining. Week strip two-month label wrap unverified.
Macros detail: account changed while open shows zeros, not skeleton. Training detail: failed re-read at midnight replaces sessions with error. Today: failed same-day refresh kept open past midnight shows failure text briefly; Energy balance card says 'No energy data for today' just after midnight; last good energy figures shown after a failed refresh with no sign it failed.
Net uses plain hyphen; VoiceOver may not say minus (blocked). If Week, Energy or Training new read never settles, no Retry. Worker exit warning recurs in the 77-suite goals set: another suite leaks a handle. Measurements: 'Enter your age/height/weight' messages only show after a press followed by clearing a field.

## Loop log
342-375: gym streak, strip, held-row sweep, calendar fixes, Goals fix (369), Row 42 built (370), Row 36 Cuisines sheet and clay re-export (372-374), custom goal persistence (376).
377: full checkpoint clean. 378, 379: bug hunts food/history and exercise-progress, no new bug. 380: scan-calibration bugs found (Blocked on Isa), counter reset.
381-382: Row 42 measurement test follow-up.
383: bug hunt on Connected apps: fixed lost connections on failed re-read; counter reset to 0.
384: bug hunt on dashboard/plan.tsx Retry state found; prompt rejected (6 steps), rewritten to 5 steps.
385: plan.tsx Retry loading state fix (in progress).