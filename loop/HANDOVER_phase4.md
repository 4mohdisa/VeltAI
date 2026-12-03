HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt), rounds 1104 to 1121

STATUS
Row 31 is still in soak. No PHASE4_ROWS.md row was newly built this session, and nothing is in progress. Last full gate (round 1121), all green: tsc 0 errors; Jest 508 of 508 suites, 4604 of 4604 tests, 10 snapshots; Go -race 49 packages ok; TestPG 101 run, 0 skipped. The only Go skips are the two paid live AI tests.

FIXES THIS SESSION (each has a test that fails without it)
- src/components/gym/PlannedValuesForm.tsx: cardio minutes take whole ASCII digits only. Test: plannedValuesForm.render.test.tsx.
- src/components/gym/ParameterForm.tsx: toParams sends only a plain decimal inside the field's min and max, because a 400 lost the queued workout. Test: parameterForm.params.render.test.tsx.
- src/components/gym/ExercisePicker.tsx and src/lib/data/gymSchedule.ts: a failed library load now offers Retry (useExercises returns refetch). Test: exercisePicker.failed.render.test.tsx.
- src/app/gym/session.tsx: Finish is blocked when a required cardio field is missing. New en key gymSession.durationRequired, added to the English-only list in localeParity.test.ts. Test: gymSessionDurationRequired.render.test.tsx.
- src/app/profile/support.tsx: feedback text is no longer cleared when Mail opens; stale "FAQ link" comment removed; house formatting restored. Test: supportMailDoubleTap.render.test.tsx.
- __mocks__/react-native-reanimated.js: adds useReducedMotion returning false.
- New streak property tests: src/__tests__/streakProperties.test.ts (Adelaide) and streakProperties.newYork.test.ts, sharing src/__tests__/helpers/streakDstProperties.ts.

DECISIONS
- Refused input saves nothing rather than being clamped or rounded, matching the Goals rule.
- New strings go in en only. Changed assertions are recorded in DECISIONS.md, including the exercise picker Retry entry.
- A mailto link never reports whether the email was sent, so support feedback is never cleared.

WAITING ON ISA
- Project Prettier config (logged in OWNER_CHECKS_phase4.md). Without one, prettier --check fails on 66 src/app files and is not a gate.
- es and fr text for gymSession.durationRequired and the 29 feedback strings.
- Row 14a parked items: the "Ask me" switch and "don't ask again".
- Earlier items carried over: phase14Regression line 154, a shared wholeNumber helper, and the kcal-only Goals range message.

GOTCHAS
- Jest runs one time zone per file (set in the docblock); changing TZ mid-test has no effect.
- Many render tests still use a now-unneeded Skeleton stand-in.
- Do not run prettier --write: it applies defaults that clash with the house style.
- Read the branch from .git/HEAD; never run git. Node 22 is at ~/.nvm/versions/node/v22.23.5/bin. Jest: --ci only, wrapped in perl alarm. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable.

NEXT
Make the cardio fields with step 1 (duration, cadence, steps per minute, split) accept whole numbers only in ParameterForm.tsx. Also not fixed: a Help screen rating counts as that day's prompt and holds the chip back for 24 hours.