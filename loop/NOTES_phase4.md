# Lume Loop Notes: Phase 4 (round 724: STOPPED, soak complete)

Status: Loop stopped. Every row is BUILT or EXACT. No row DIFFERENT or PARTIAL. Rows 36, 39, 41, 42 BUILT (41 owner check pending). Rows 37 and 38 moved to body3d project (BODY3D_PLAN.md), not in this loop.

Final gates (round 724 checkpoint, green): tsc 0 errors. Jest 779 of 779 suites, 6,335 of 6,335 tests, 10 snapshots. Last full run before this was 713 (777 suites, 6,328 tests).

Soak: counter 10 after clean round 723. Rounds 714 to 723 clean. Checkpoints do not count. Check SOAK_READ_phase4.md has lines for 721, 722, 723.

Owner checks: see OWNER_CHECKS_phase4.md. Main: device checks rows 36, 39, 41, 42 (kg and lb); TRIAL_DAYS 7 against App Store; native review of es and fr customFood.calorieError and dashboard.energyLoading; live Gemini photo scan; rotate Gemini test key; Maestro install; E2E account; hosted migrations; Strava and WHOOP terms and logo; Apple Artwork Licence and Apple Health icon; reminders on by default; CLAUDE.md Phase 4 line; em dash copy call; streak spinner VoiceOver double read (device only).

Open post launch items (not blocking stop): calories card goals loading and error (product call, needs en, es, fr copy); spinner screen reader label is failed text on six cards (needs copy); gesture handler worklet warnings in Food tab suites (test only); busy states checked in Jest only; round 712 has no soak line.

Blocked on Isa (do not retry): Apple Health read scope; scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume wording; label scan router.back; app-wide double back; kJ preference; kcal per 100 g when kJ chosen; 0 eaten for unlogged days; kJ on kcal-only screens; WHOOP terms and Apple artwork licence; Keep my plan and Not now double back; _raw deletion; search result plus logs twice on double tap.

Parked (post launch): see previous list in NOTES_phase4 history (signup and onboarding placeholders, paywall trial copy, food and gym cleanups, summary and home spinners, duplicated guards, Profile label, weigh-in validation, test gaps, delete-account double tap, em dash copy, WHOOP source label).

Not fixed: carbs floored at 0; setting change during launch read can lose; shared useApi older read can land after newer; training days never reach server; heavy user on low target protein and fat exceed calories; signed-out lume://food still opens; training-days.tsx:40 Continue may double push Cuisine; 'HTTP undefined' in three failure messages (probably mock); useInsights dismiss sends twice if called twice for one id; React act warning once per file.

Decisions: Calorie floor 1500 (1200 female). Custom goals per account. Deletion: Clerk first; 404 means deleted. Only src/lib/purchases/revenuecat.ts imports RevenueCat. No health or body values in analytics. Analytics off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default. Unknown numbers show a dash, never zero. Body weight band 30 to 300 kg. Live AI only in row 20 and owner checks, 30 a day. Jev advisory only. Double push fix: usePushOnce (src/lib/nav.ts). Back and Close re-arm on next frame. Push guards live in shared components. Ownership guard per account or session (src/lib/ownerGuard.ts). First read shows skeleton; only retry keeps the notice. Try again hidden, not disabled, while busy. No new strings during soak.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. TZ Australia/Adelaide. Jest: --selectProjects node render --ci. Repo folder is LumeAI, not VeltAI. No git for Claude Code; read .git/HEAD.