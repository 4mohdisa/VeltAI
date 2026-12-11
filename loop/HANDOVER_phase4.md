HANDOVER: loop/phase4 (repo folder LumeAI), rounds 698 to 712

ROWS
No PHASE4_ROWS.md row changed this session. Rows 36, 39, 41 and 42 remain BUILT (41 with an owner check pending). All work was soak row 31. Nothing is in progress.

BUILT THIS SESSION
- 703: closing the anomaly banner twice in one frame dismisses once (ownerGuard per session).
- Busy state on failed notices: while Try again reads, the notice stays with a spinner and Try again is hidden. Done on the streak screen (701), Energy (704), Gym tab (706), Summary tab's three notices (707), Today card's two notices (708), muscle chart (710), patterns card (711).
- 709: the logged Today card shows its skeleton during the first range read.
- 712: hydrationErrorScreens.test.ts now reads conditional notice messages and fails on any notice it cannot read.
Last full run, after 712: tsc 0 errors, Jest 777 of 777 suites, 6,328 of 6,328 tests.

FILES
- loop/SOAK_READ_phase4.md (append only), loop/NOTES_phase4.md (not mine to edit).
- src/components/display/LoadFailedNotice.tsx (busy prop), src/lib/ownerGuard.ts.
- src/app/gym/streak.tsx, src/app/energy.tsx, src/app/(tabs)/gym.tsx, src/app/(tabs)/index.tsx.
- src/components/gym/TodayCard.tsx, MuscleChart.tsx, GymPatternsCard.tsx; src/components/ai/AnomalyBanner.tsx.
- src/__tests__/hydrationErrorScreens.test.ts.

DECISIONS
- A first read shows the skeleton; only a retry after a failed read keeps the notice.
- Try again is hidden, not disabled, while busy.
- Spinner text: "Loading your streak" only where the read is the streak or gym read (streak screen, Gym tab, Summary streak line). Elsewhere the failed text stays, because no strings may be added.
- One new string, dashboard.energyLoading, in en, es and fr (round 704, when strings were allowed).
- Energy needed no double-tap guard; its hook batches two taps into one read.

GOTCHAS
- Node 22 at ~/.nvm/versions/node/v22.23.5/bin, TZ=Australia/Adelaide, Jest with --selectProjects node render --ci.
- No git commands; read .git/HEAD.
- hydrationErrorScreens.test.ts reads source text. Run it after any LoadFailedNotice change; exact-path runs missed it in 707.
- The Gym tab renders several notices with the same failed text; scope test matchers to one notice.

NOT FIXED
- Soak log: counter of 3 after 711 is wrong (the checkpoint then failed); no lines for the failed checkpoint or round 712.
- Spinner screen reader label is the failed text on Macros, gym card, Today card, muscle chart and patterns card; needs en, es, fr copy.
- es and fr wording of dashboard.energyLoading has no native review.
- useInsights dismiss still sends twice if called twice for one id.
- Stale header comment in hydrationErrorScreens.test.ts says the streak screen is parked.
- Busy states are checked in Jest only, not on a device.
- Seven suites print act() warnings.

NEXT
Busy state for src/components/gym/MyScheduleCard.tsx, the last Gym tab notice, then the remaining read-type notices one per round.