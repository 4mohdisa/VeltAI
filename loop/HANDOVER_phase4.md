HANDOVER: Lume Phase 4, branch loop/phase4

Rules: never switch, push, merge or commit (the loop script commits). Never edit loop/NOTES_phase4.md. Node 22, TZ=Australia/Adelaide, jest --ci, LUME_TEST_LIVE_AI unset. No simulator or Maestro outside row 23. New strings go in en only, with the key added to ENGLISH_ONLY in src/__tests__/localeParity.test.ts. End each round with DONE, CHECKED, BLOCKED, NEXT.

ROWS (PHASE4_ROWS.md tally: 48 of 50)
- 40 BUILT: in-app icons use Icon, FlameGlyph draws the streak flame, and the freeze snowflake was already an SF Symbol.
- 37 BUILT: src/components/body/BodyFigure.tsx with path data in bodyRegions.ts. One shape per region, front and back views, highlights map, decorative prop. Gaps: sex presets, body fat and muscle 0 to 1, debug preview route.
- 38 BUILT: src/app/onboarding/body-type.tsx cards use BodyFigure. Sex-matched figures parked.
- 39 PARTIAL: item 1 done (heat map on src/app/gym/muscles.tsx). Item 2 (Goals "Your progress" figure) parked, nothing built.
- 41 DIFFERENT: parked, no official brand files.

ROW 31 SOAK (rounds 1 to 5 done; nothing in progress)
- Goals (src/app/profile/goals.tsx): a failed read no longer shows "Add your measurements".
- Measurements (src/app/onboarding/measurements.tsx): cm to ft/in no longer gives 12 inches; trailing text after a weight or cm height is refused; a stored cm height shown in ft/in is kept until edited; the blank ft/in message shows once under the pair.
- src/components/display/LoadFailedNotice.tsx: Retry has a 44 pt touch area via hitSlop.
- Goal (src/app/onboarding/goal.tsx): now scrolls.
- Next: round 6 on src/app/onboarding/activity.tsx, which likely has the same clipping (four image cards, no scroll). training-days.tsx may too.

DECISIONS
- Row 39 item 2 was not built because the app has no weight trend: profile weight is only the onboarding weight and api.bodyWeight has no caller. Isa must choose a weigh-in source.
- The Muscle focus heat map uses volume share (no session counts exist), a fixed "average" figure, and is decorative for screen readers.
- Blank inches count as 0, kept as existing behaviour.
- Two Goals product decisions are logged in OWNER_CHECKS_phase4.md and left unchanged: Custom with no measurements stores zero targets; a plan change with no measurements says "Try again".

GOTCHAS AND UNFIXED
- Component render tests must be named *.render.test.tsx. react-native-svg host nodes repeat testIDs with numeric colours.
- Prettier is not a gate.
- Device checks pending in row 23: figure looks, Retry hitSlop, goal scroll, "Very active" truncation.
- The blank ft/in state has no black border on the boxes.
- Body type cards could use BodyFigure's decorative prop.
- figureLabel and figureLabelBack need es and fr text.
- The emoji field in cuisines.ts is unused.
- The no-streak empty state on src/app/gym/streak.tsx still uses the SF Symbol flame.
- Last full gate, before row 39 item 1 and the soak rounds: tsc 0 errors; Jest 646 suites, 5,501 tests.