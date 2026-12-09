# Lume Loop Notes: Phase 4 (round 395)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never touch src/components/body or body3d work. Never stop while a row is DIFFERENT or PARTIAL. No git commands by the manager. Prompts: up to 8 numbered steps, name the branch.

## Status
BUILT: 2e (owner confirm pending), 11 (owner check pending), 14a, 36 (device look pending), 39 (owner check pending), 40, 41 (owner check pending), 42.
Moved to body3d: 37, 38.
PARTIAL: 31 soak. Counter 0 of 10 (391 and 394 fixes reset it).
Checkpoint 392 clean: tsc 0; Jest 727 suites, 5,947 tests; Go race 50 packages ok.

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11 (HealthKit, prebuild --clean, new dev build). Row 36: clay size, Cuisines sheet scroll. 14a: chip steps, keyboard over note box, WeekStrip label wrap.
Gemini live check; rotate LUME_TEST_GEMINI_API_KEY; install Maestro; E2E_EMAIL and Clerk dev key; hosted migrations and lume.fit deploy.
Row 41: Strava zip, WHOOP terms and logo, Apple artwork licence. Row 39: manual entry default; bodyProgressInputs mapping.
Goals: Recommended to Custom keeps numbers, macros re-split, goal mode saved.
es and fr still English (fallback): week chart title, VoiceOver summary, Daily net labels.

## Blocked on Isa (do not retry)
Scan calibration (380): a food can sit under eat more and eat less; % can pass 100.
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Clerk, SDK 57, npm audit, nested screens. Streak for imports.
Ask Lume 402 false no-answer. aiBrain 403 consent push. Label scan 402 router.back. App-wide double back. saveScannedItem row-ready check. Privacy AI switch on failed read. Saved meals servings choice. Unread queue. Deep links. Meal history back pill. Privacy Back with nothing behind.
Food tab Retry: calories card and meal history stay hidden until a read succeeds.
Shared useEnergyRange: missing-week check.
Sex and target weight: Continue gate and press-to-reveal path.
Row 31 nutrition: failed first read with nothing stored shows 0 and No meals logged.
Week chart stacking: carbs includes fibre for USDA rows only. Data decision.
Subscription (shared hook): Try again shows no loading when a record is held; a failed store read looks like Not subscribed; server lags store after restore or purchase.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose, poweredByStrava, kJ, dashboard kilojoule. 14a es and fr feedback not required.
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; three Gemini clients; queue key in 8 test files; isSessionExpired unused; expo-router mocks per file; cuisine.tsx image map.
Queue __resetForTests clears session subscribers.
Candidates: WeekEnergyCard i18n; 15 s launch wait on network; food pull to refresh blanks rows; WHOOP sessions no label; gym history capped at 200.
Other: refused delete no message; long-press Delete meal; recipe Retry 250 ms; calendar subtitle; Insights skeleton during consent; exercise history skeleton; muscles card vanishes; plan.tsx Synced N min stale and disconnect no confirm; connected apps buttons during retry; exercise-progress two issues; week footnote tie-break.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom goals saved per account with goal mode; cleared on sign-out, expiry, account switch and Reset.
Deletion: Clerk first; 404 means deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account.
Legal links open lume.fit. Manual entries win over Health samples. Health read off by default; steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms.
Feedback: per-feature don't-ask in lume.feedbackDontAskAgain; sign-out clears it; server accepts only the 13 app feature keys. Held list stays visible during a re-read after a rating.
Held rows stay visible during retry. Week chart uses weekSettled. Gym streak uses gymRead. Week footnote: largest remainder, sums to 100.
391: a new bug resets the soak counter to 0. Jev advisory only.

## Gotchas
nvm use 22; TZ Australia/Adelaide; put --ci last after --selectProjects; projects node and render. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify.
Render tests in src/__tests__/render. Source-text suites pin exact lines. go test needs -count=1. New en-only keys go on ENGLISH_ONLY. allText throws on Today; use findAll. A mocked fetch that never settles triggers the worker exit warning. zsh aborts on unmatched globs.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer with older. Macros account change shows zeros. Training failed re-read at midnight. Today stale energy after failed refresh. Net plain hyphen (blocked). Worker warning in 77-suite goals set (untraced). Older measurement tests press a disabled Continue through its handler.
Shared useApi: an older read can land after a newer one and drop a fresh rating (shared hook, parked). feedback.tsx uses router.back() after send, not closeOrFallback (safe today).

## Loop log
392: checkpoint clean.
393: account.tsx named as hunt, but no hunt ran. Counter unchanged.
394: hunt on src/app/profile/feedback.tsx. Bug found and fixed: a failed re-read after a rating replaced the list with an error. Failing tests first, then fixed; tests 8 of 8 suites. Counter reset to 0.
395: hunt on src/app/profile/account.tsx (chosen by manager). Soak rule: a clean hunt round adds 1 to the counter; any new bug resets it to 0.