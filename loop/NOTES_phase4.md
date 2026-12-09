# Lume Loop Notes: Phase 4 (round 377, 9 Dec 2026)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never touch src/components/body or body3d work. Never stop while any row is DIFFERENT or PARTIAL. No git commands. Prompts: ONE screen or component per prompt, max 4 numbered steps, say built and tested (never verified), name the branch in every prompt.

## Status
BUILT: 11 (owner check pending), 14a, 36 (PNG trim done, device look pending), 39 (owner check pending), 40, 41 (owner check pending), 42, 2e custom goal persistence (owner confirm pending on saving mode with numbers).
NOT DONE, in this order:
- Round 377: full checkpoint (tsc, full Jest, Go race). Fix DECISIONS.md line near 1299 (custom goals now persisted per account).
- Row 42 follow-up (parked): older measurement tests that press Continue with blank fields still pass; move them to the disabled path.
PARTIAL: 31 (soak). Counter 0 of 10. Round 375 checkpoint was clean (tsc 0; Jest 721 suites, 5,926 tests). A clean run counts as 1. Any new app bug resets it. Round 377 result decides the next count.
Moved to body3d: 37, 38.

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11 (HealthKit app ID, prebuild, new dev build). ios/ is stale: npx expo prebuild --clean.
Row 36: cards draw 20 to 60 percent larger in the same 56 pt box; Settings Cuisines sheet may not scroll on a small phone (BottomSheet). Check on device.
14a device: chip steps, keyboard over the note box. WeekStrip two-month label may wrap on a narrow phone.
Gemini live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro. Set E2E_EMAIL and dev Clerk key. Hosted migrations and web deploy to lume.fit.
Row 41: Strava zip into assets/brand/strava; WHOOP terms and logo; Apple artwork licence.
Row 39: manual entry is default weigh-in source; Isa to confirm bodyProgressInputs mapping.
Goals: confirm Recommended-to-Custom keeps typed numbers; confirm macros re-split via deriveTargets; confirm saving goal mode with the numbers (2e).
es and fr still English (fallback): Week chart title, VoiceOver summary, Daily net day labels.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign (includes Daily net hyphen), unknown units, whole-gram chips. Clerk, SDK 57, npm audit, nested screens. Streak for imports.
Ask Lume 402 false no-answer. aiBrain 403 consent push plain navigate. Label scan 402 router.back. App-wide double back. saveScannedItem row-ready check. Privacy AI switch on failed read. Saved meals servings choice. Unread queue. Deep links. Meal history back pill. Privacy Back with nothing behind goes home.
Food tab Retry: calories card and meal history link stay hidden until a read succeeds (product decision).
Shared useEnergyRange: missing-week check on Week, Energy, Training (decision for Isa).
Row 42: sex and target weight on press-to-reveal path; add to disabled rule only if Isa asks.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose text, poweredByStrava, kJ range wording, dashboard kilojoule strings. Row 11 purpose strings en only. 14a es/fr feedback strings not required.
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; three Gemini clients; saved dish edit from stale id; queue key in 8 test files; isSessionExpired unused; expo-router mocks per file; gym strip finder in two Gym test files; internal/aiquota, energy, entitlement, subscription lack own tests. cuisine.tsx keeps its own copy of eight image paths; read from shared data and use OptionCard.
Queue __resetForTests clears session helper subscribers too; tests using it stop account-change handling for the rest of the file.
Candidates: WeekEnergyCard i18n not reactive; launch waits 15 s on network; food pull to refresh blanks rows; WHOOP sessions have no label; gym history loads at most 200 sessions.
Other: refused delete removes row with no message; long-press Delete meal hard to find; recipe Retry keeps error 250 ms; calendar failed read drops subtitle; Insights no skeleton during consent check.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode; macros re-split via deriveTargets. customGoalsSet flag keeps user-set custom targets through a look at Recommended; Reset to recommended and sign-out clear it. kJ kept as fractional kcal. resetGoalsToAi never zeros.
Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets.
Legal links open lume.fit. Manual entries win over Health samples. Health read off by default; steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms.
Feedback: per-feature don't-ask in lume.feedbackDontAskAgain; sign-out clears it; server accepts only the 13 app feature keys.
One-tap + logs 100 g per tap. closeOrFallback for any close or back. pushOnce for router.push. Fix on the screen only; shared helpers unchanged.
Held rows stay visible during retry; skeleton only when loading and nothing held. Week chart uses weekSettled. Gym streak uses gymRead. Calendar 'held' = read landed for this account.
Training energy follows the energy unit. Row 39 weigh-in: manual entry is the source. Week, Energy, Training show skeleton over stale held days after 7+ days away.
Today gymRead and foodRead reset on account change; heldFood not reset (regression test kept). Jev advisory only.
Row 36 trim: Option A (re-export from originals). Originals kept out of the repo (in /tmp, re-downloadable from MANIFEST.json) so the asset size test passes.
376: custom goal persistence on device storage (lume.customGoals.<account id>, via secureStore), not a backend route. Goal mode saved with the numbers. Expired session and account switch also clear the record.

## Gotchas
nvm use 22; TZ Australia/Adelaide; Jest --ci; pass file lists through xargs. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify.
Render tests: src/__tests__/render/*.render.test.tsx. Add new hooks to src/lib/data/index.ts. Many tests mock expo-router locally: a new hook must go in each copy.
BSD sed has no \b; use perl. Source-text suites pin exact lines: grep src/__tests__ for the file name. go test without -count=1 reuses cached results.
To prove a test fails on old code, swap the old condition back temporarily, then restore. New en-only key goes on ENGLISH_ONLY. allText throws on Today; use findAll. Week day button finder must exclude the In & out and Net switch.
Mocked fetch that never settles triggers the Jest worker exit warning; watch for it.

## Not fixed
Carbs floored at 0. Keyboard may cover feedback note box. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer version with older when joining. Week strip two-month label wrap unverified. history.tsx day labels go stale past midnight.
Macros detail: account changed while open shows zeros, not skeleton. Training detail: failed re-read at midnight replaces sessions with error. Today: failed same-day refresh kept open past midnight shows failure text briefly; Energy balance card says 'No energy data for today' just after midnight; last good energy figures shown after a failed refresh with no sign it failed.
Net uses plain hyphen; VoiceOver may not say minus (blocked). If Week, Energy or Training new read never settles, no Retry. Worker exit warning recurs in the 77-suite goals set: another suite leaks a handle. Measurements: 'Enter your age/height/weight' messages only show after a field is cleared following a press.

## Loop log
342-349: gym streak and strip fixes, held-row sweep, calendar fixes.
350, 358, 360, 363, 366, 375: checkpoints clean (tsc 0; Jest 710-721 suites; Go race 50 packages ok at 366).
351-357, 359, 361, 362, 364, 365, 367, 368: Week/Energy/Training/Today/Calendar held-row and unit fixes, with render tests.
369: Goals Recommended-to-Custom overwrite fixed (customGoalsSet).
370: Row 42 built (disabled Continue with hint, 9 tests).
371: Rejected prompt (two screens). Row 36 not touched.
372-374: Row 36 Cuisines sheet, measured, clay PNGs re-exported (1,077,163 bytes). Device look pending.
375: checkpoint clean, no file changes.
376: custom goal persistence built and tested (8 tests, old-code proof). No simulator flow, no full Jest run.
377: full checkpoint sent (tsc, full Jest, Go race, DECISIONS.md line fix).