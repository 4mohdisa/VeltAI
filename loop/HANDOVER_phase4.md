HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt), rounds 1228 to 1243

STATUS
No PHASE4_ROWS.md row was newly built. Row 31 stays PARTIAL. Its notes have one line per round up to 1238. The plan screen round and rounds 1242 and 1243 have no line, because those prompts said not to add one. Nothing is in progress.

BUILT (each bug test failed on the old file, cmp checked)
- 1229: barcode-scan.tsx drops a late lookup answer after a sign out or account switch.
- 1231: useLoggedDays (src/lib/data/foodDays.ts) is tied to queueSession(), like energy.ts. Old days are cleared and read again.
- 1233: calendar.tsx shows SkeletonList while loading with no days held.
- 1235 to the plan round: double-tap push guards in LumeTabBar.tsx (add menu rows), food/meals.tsx (new recipe), (tabs)/food.tsx (four /food/add pushes), (tabs)/gym.tsx (six pushes) and dashboard/plan.tsx.
- 1243: fixed the two failures from checkpoint 1242. oneTapGymLog.test.ts now expects open('/gym/log-session'). The French weekday test in gymCards.emptyStates is pinned to Wednesday 2 Dec 2026, because "Mon programme" matched "Mon" on Saturdays.
- Clean rounds: 1228 saved.tsx, 1232 meals.tsx, 1234 energy reads after sign out.

LAST CHECKPOINT (1242)
- tsc: 0 errors.
- Jest: 534 of 536 suites, 4,729 of 4,731 tests, 10 snapshots. The 2 failures were fixed in 1243, but the full suite has not been rerun.
- Go -race: 49 packages ok.

DECISIONS
- Push guard: one ref per screen, checked first, set on push, reset by useFocusEffect. In LumeTabBar the reset is the plus press. It is written out in each file, not a shared hook.
- Read hooks follow energy.ts: they key on queueSession() and reset in the render that sees the change.
- Extend the existing test file before adding a new one.

GOTCHAS
- Read the branch from .git/HEAD. Never run git.
- Node 22 is at ~/.nvm/versions/node/v22.23.5/bin.
- Jest: --ci only, inside a perl alarm, never -u. Never run prettier --write.
- Go needs LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable.
- zsh does not split $VAR file lists. Pass each path on its own.
- The render setup.ts router mock has useFocusEffect. Some tests use their own local router mocks, and those need the same stand-in.
- Source-grep tests (oneTapGymLog) run in the non-render Jest project and break on refactors.
- Do not run pgrep -fl on node wrappers (it leaks secrets).

NEXT
Add the Food tab calendar push guard in src/app/(tabs)/food.tsx (the day label and week strip push /food/calendar).

SPOTTED, NOT FIXED
- Unguarded pushes: the food.tsx pushes to Nutrition, the detail sheet and custom food.
- The push guard is duplicated in five files; it could become one shared hook.
- A stale comment in gymStreakStripFootnote.render.test.tsx.
- After a sign out, the read hooks send one request with no token. It gets a 401, which is harmless.
- Open from the earlier handover: es and fr text, null quiet hours, 0 kcal rule, formatGrams, server limits, 403 source.