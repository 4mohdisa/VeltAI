HANDOVER: loop/phase4, rounds 619 to 633

ROWS
- No row in PHASE4_ROWS.md changed state this session. Everything was Row 31 soak work.
- Rows 20 and 41 stay BUILT with owner check pending; rows 36, 39 and 42 stay BUILT.
- Row 31 soak counter: 0. The bug fixes in rounds 623, 627, 629, 632 and 633 kept it there.
- Nothing is in progress.

BUILT THIS SESSION (each fix written test first)
- food/saved.tsx (My dishes): the screen is keyed on queueSession, so the search box empties on a sign-out or account switch. Test: savedAccountSwitch.render.test.tsx.
- gym/exercise-progress.tsx: a missing weight, reps or sets shows a dash. The bar is empty, not the 7% minimum, and "Best set" shows a dash instead of "0 sets". Test: exerciseProgressMissingFigures.render.test.tsx.
- gym/freeze.tsx and gym/history.tsx: a failed read over stored data now shows LoadFailedNotice with Try again above the kept card or rows. Tests: added to gymFreeze.emptyStates and gymHistoryKeepsRows.
- gym/log-session.tsx: "Only some of it" rows show a dash for unknown planned sets, reps or minutes. Test: added to gymLogSessionSomeOfIt.
- Soaked clean: quick-add.tsx, label-scan.tsx.
- Last full checkpoint (round 630): tsc 0 errors; Jest 759 of 759 suites, 6,213 of 6,213 tests. Rounds 632 and 633 then added 2 tests.

FILES
The files above, their tests under src/__tests__/render/, and loop/SOAK_READ_phase4.md.

DECISIONS
- Unknown figures go through figureText and isKnownFigure from src/lib/food/detailSubject.ts, which give an en dash.
- A failed read over stored data keeps the data and shows the notice above it, matching gym/streak.tsx:54.
- The account reset is the inline wrapper keyed on useSyncExternalStore(subscribe, queueSession), with no shared helper.

GOTCHAS
- Node 22: ~/.nvm/versions/node/v22.23.5/bin. Set TZ=Australia/Adelaide. Run Jest with --selectProjects node render --ci.
- The repo has no Prettier config. Running prettier rewrites a whole file in double quotes, so use ESLint only.
- allText() returns JSON text, not a list. Collect text with findAll on string children.
- No git: check changed files with a /tmp marker and find -newer. loop/loop.log changes on its own.

NOT FIXED
- Em dashes ('—') where figureText gives an en dash ('–'): exercise-progress (no personal best) and the log-session celebration.
- log-session volume counts an unknown planned weight, sets or reps as 0. Its rows show the plan's weight unit, not the user's.
- muscleName repeats muscleLabel. Muscle names are English in every language.
- The freeze sheet says "0-day streak" when the current streak is 0.
- Not checked: My dishes' Unsave dialog across an account switch.
- history.tsx rows are indented one level shallow (existing).
- Carried over: the screen reader reads "em dash, Longest" on Settings; no busy indicator on streak Try again; OWNER_CHECKS_phase4.md lines 269 to 271 overlap.

NEEDS ISA
Unchanged: the "day streak" caption under a dash, the shared calendar icon, the WHOOP terms and Apple artwork licence, the Apple Health read scope, reminders on by default, and the kJ preference.

NEXT
Soak src/app/gym/muscles.tsx. After it: new-template, schedule, session, templates.