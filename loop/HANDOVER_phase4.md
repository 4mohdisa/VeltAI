HANDOVER: loop/phase4, rounds 437 to 455 (rows 42, 36 and 39)

ROWS
- Row 42 is BUILT. Row 36 is BUILT. Row 39 was already BUILT and has a new 10 Dec note.
- Nothing is in progress. The round 455 code has had no full checkpoint yet.

BUILT
- Row 42: src/app/food/label-scan.tsx. A blank calories, protein, carbs or fat never saves as 0: dash placeholder, Save off with a hint, and fields start blank after a failed read.
- Row 36: scripts/trimOnboardingPng.js (Node built-ins only) trimmed 37 of the 40 onboarding PNGs. Shipped PNGs total 1,034,126 bytes. Originals are in assets/onboarding/_raw (git-ignored). src/app/onboarding/cuisine.tsx takes its images from CUISINE_OPTIONS.
- Row 39:
  - src/lib/data/weighIns.ts: WeighIn, toWeighIn, saveWeighIn.
  - src/lib/data/weightProgress.ts: useWeightProgress(days or 'all').
  - src/app/profile/goals.tsx: the Your progress card, Log weight (through saveWeighIn, optional 140-character note) and the history all share one read.
  - src/components/domain/WeighInHistory.tsx: weigh-in history, newest first.

LAST CHECKS
- Round 454, full: tsc 0 errors; Jest 741 suites, 6,017 tests; Go race 50 packages ok. Recorded in CHECKPOINT_phase4.md.
- Round 455, Goals tests only: 22 suites, 195 tests pass; tsc 0 errors.

DECISIONS
- No ClayGraphic component: OptionCard's image slot and CUISINE_OPTIONS already show the approved clay PNGs.
- weightProgress is its own name, because bodyProgressInputs (src/lib/body/progress.ts) already exists for the 3D project.
- One /api/body-weight read on Goals. The history does not use useWeighIns: a second read showed the error twice and left one Retry stale.
- PNG encoding picks the smallest of six filter choices; filter 0 alone grew the files 38%.

GOTCHAS
- PARTIAL is not a status word in PHASE4_ROWS.md; rows are BUILT or DIFFERENT.
- Passing test paths together with --selectProjects ran the whole suite.
- A 500 is retried by the API client, so failing reads in tests use 400.
- ENGLISH_ONLY already spreads goals.logWeight and goals.weighIns; do not add those keys again.
- es and fr have no goals.logWeight section.
- I ran git check-ignore in round 454 against the no-git rule.

NOT FIXED
- CHECKPOINT_phase4.md is not git-ignored.
- useWeighIns was deleted in round 458 and is not in the repo.
- The 140-character note limit is enforced by the input only.
- A failed re-read drops held rows (shared useApi).
- History dates have no year, and the list has no limit.
- Label scan: fibre still starts at 0, and the live total shows 0 while a figure is blank.
- useGymRange day-change problem; dev catalog quick add logs 0 g; Energy colours and "+0 kcal surplus".

FOR ISA (see OWNER_CHECKS_phase4.md)
- Wording of the en-only hints and the new strings "Note (optional)", "Weigh-ins" and "No weigh-ins yet."
- Whether custom food should require all three macros.
- Device check of the trimmed @2x and @3x image shapes.
- Confirm the OptionCard reuse, the weightProgress name and the shared read.

NEXT
Full checkpoint: tsc, full Jest and Go race.