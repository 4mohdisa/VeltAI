HANDOVER: loop/phase4, rounds 456 to 471

ROWS
- Rows 36, 39, 41 and 42 are BUILT. Row 41 is BUILT with owner checks pending.
- Nothing is in progress. The round 471 full checkpoint covers all code.

LAST CHECK
- Round 471, full: tsc 0 errors; Jest 742 suites, 6,035 tests; Go race 50 packages ok, uncached. Recorded in CHECKPOINT_phase4.md.

BUILT
- src/lib/data/weightProgress.ts: useWeightProgress keeps the last good weigh-ins and points through a re-read and a failed one, and resets on account change. A failed first read falls back to Apple Health samples. Fields readFailed and weighInsRead replaced rereadFailed.
- src/app/profile/goals.tsx: the Your progress card keeps its chart, with the failure and Retry above it. The skeleton shows only on a first read.
- src/components/domain/WeighInHistory.tsx: shows the failure, not the empty line, until a read has worked.
- src/lib/data/weighIns.ts: useWeighIns deleted (no app caller).
- src/app/food/custom-food.tsx: a blank calories field shows the hint customFood.caloriesNeeded (en only).
- src/app/gym/history.tsx: the Strava logo, through BrandIcon (src/components/display/BrandIcon.tsx), beside the "Powered by Strava" text.

DECISIONS
- No second brand component: BrandIcon already existed.
- The custom food calories placeholder stays "kcal": scanCards.strings.render.test.tsx asserts it.
- The custom food sheet falls back to the Food tab, not /profile: it opens there and a test asserts it.
- Unreadable fibre text is dropped on purpose (tested).
- The 66 lb edge is parked: the helper is shared with onboarding and needs Isa's choice.
- One failure notice on the Goals card. The history adds its own only when no read has ever worked.

GOTCHAS
- Jest: `--selectProjects render --ci <paths>` runs only the named files. With `--ci` first, the paths are swallowed and whole projects run.
- Go: add `-count=1`, or all 50 packages return cached.
- Failing reads in tests use 400; the client retries 500s.
- No git commands, except `git branch --show-current` when a prompt allows it. Reading .git/HEAD also works.
- Status words go only in the status column of PHASE4_ROWS.md.
- The manager owns loop/NOTES_phase4.md and the soak counter.

NOT FIXED
- NOTES Parked still lists three Goals items fixed in rounds 467 and 470.
- 66 lb is refused although the message names 66 as the minimum; 661.4 lb is accepted.
- A server refusal after the custom food sheet closes is not shown.
- A 0 kcal custom food cannot be saved.
- WHOOP sessions have no source label.
- Label scan: blank figures save as 0 through typedFigure; the live total shows 0.
- The 140-character note cap is enforced by the input only; history has no year and no row limit.

FOR ISA (OWNER_CHECKS_phase4.md)
- Six Row 41 items.
- Three custom food items.
- The 66 lb bound.
- Device looks at the Goals failure line and the gym history logo.

NEXT
Soak round on label scan.