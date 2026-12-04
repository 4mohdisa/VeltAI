HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt), rounds 1349 to 1364

STATUS
No PHASE4_ROWS.md row was newly built. Every row is still BUILT, none EXACT; Row 31 stays PARTIAL. Nothing is in progress.
- Checkpoint 1349 (in loop/CHECKPOINT_phase4.md): tsc 0, Jest 550 suites / 4,866 tests / 10 snapshots, Go -race 50 packages ok, lint 0.
- Since then, tests have run only in their own suites. The full checkpoint is due at round 1365.

BUILT
- 1351: src/app/gym/session.tsx seedOf: a weight from the last session keeps its own unit, never the plan's. Test: render/gymSessionLastUnit.
- 1358: freezes wait for the server.
  - applyFreeze in src/lib/data/mutations.ts waits for the server, checks the session, and throws when refused.
  - src/app/gym/freeze.tsx uses ownerGuard(queueSession) and shows an error toast.
  - New en key gym.freeze.failed, added to the ENGLISH_ONLY list in localeParity.test.ts.
  - featureUse.test.ts now awaits applyFreeze. Test: render/freezeRefused.
- 1359: streakFromApi in src/lib/data/mappers.ts no longer reads a frozen day as trained. Test: frozenDayNotLogged.
- 1360: src/lib/data/gymStore.ts:
  - the store's applyFreeze sets freezeDate;
  - countToday refunds a freeze on a frozen day, and notes it only when it refunds, so uncountDay can undo it.
  - Test: frozenDayTrained.
- 1363: src/__tests__/data/gymStreakProperty.test.ts, 5 properties with seed 1363. Proven against bugs 1359 and 1360.

NO BUG FOUND
- gym log-session save path, new-template, schedule, templates (the app has no delete path), Gym tab focus refresh, food log save path.
- The reported "leave alert Save during the status check" bug was false; the Finish already running saves once.

DECISIONS
- Freezing fails offline instead of queueing, because the server only freezes today.
- A failing test is never left in the tree; a test that can't fail is deleted.
- Refactors are not Row 31 work. Review round 1364 listed duplicates (frozenToday rule written twice, "one freeze" hard-coded twice, freezeDate and frozenDates both store the freeze day, repeated test setup) and changed nothing.

BLOCKED ON ISA
- es and fr text for gym.freeze.failed.
- Confirm freezing should fail offline.
- gymSession.unitKg always says kg.
- What a weight with no unit means (session.tsx uses the user's unit; log-session, TodayCard and the server use kg).
- Save in the leave alert when the status read fails.
- es and fr plannedSetsWeight space.
- Bodyweight reps in muscle volume.
- Whether launch needs a way to delete a workout.
- The two unit migrations for hosted Supabase (OWNER_CHECKS_phase4.md section 6).

SPOTTED, NOT FIXED
- The freeze sheet offers Done on a day already trained; the server refuses and the user sees "Try again".
- A quick log during an in-flight freeze leaves the device out of step until the next refresh.
- The offsetDays parameter on applyFreeze is a trap (the server freezes only today).
- Saved-food create/delete skips the offline queue.
- schedule.tsx header comment contradicts its rollback.
- log-session.tsx line 74 stores the English fallback 'Exercise'.
- 'Nice' leaves the log sheet open when nothing is behind it.
- createTemplate has no idempotency key.
- 65 old .bak files sit in /tmp.

GOTCHAS
- Never run git; read .git/HEAD. Node 22 is at ~/.nvm/versions/node/v22.23.5/bin.
- Jest: --ci inside a perl alarm, TZ=Australia/Adelaide, never -u, never prettier --write. Use ${=VAR} for file lists in zsh.
- Go: LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable, with -count=1.
- Prove each new test by removing its fix; keep backups in /tmp and delete them after.
- frozenDayTrained.test.ts sits in src/__tests__/, not data/.

NEXT
Checkpoint at round 1365: tsc, full Jest, Go -race ./..., lint.