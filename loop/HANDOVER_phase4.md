HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt), rounds 1365 to 1379

STATUS
No PHASE4_ROWS.md row was newly built. Every row is still BUILT, none EXACT; Row 31 stays PARTIAL. Nothing is in progress.
- Checkpoint 1365 is logged in loop/CHECKPOINT_phase4.md: tsc 0, Jest 554 suites / 4,876 tests / 10 snapshots, Go -race 50 packages ok, lint 0.
- An unlogged recheck after round 1369 gave tsc 0 and Jest 557 suites / 4,884 tests.

BUILT
- 1366: freeze Done is disabled unless lastGymDate is yesterday (src/app/gym/freeze.tsx). Test: render/freezeDoneDisabled.
- 1367: saved-food create and delete now queue offline (saveFood and unsaveFood in src/lib/data/mutations.ts). Test: savedFoodOffline.
- 1369: 'Nice' and the X on the gym log sheet fall back to the Gym tab (log-session.tsx). Test: render/gymLogNiceClose.
- 1371: the offsetDays parameter is removed from applyFreeze, both the mutation and the store (gymStore.ts). Test: freezeAppliesToToday.
- 1372: new closeOrFallback(nav, path) in src/lib/nav.ts. Used in freeze.tsx (Gym tab), and in quick-add.tsx, saved.tsx, add.tsx, detail.tsx (3 exits) and custom-food.tsx (Food tab). Each has a *Close.render.test.tsx.
- 1368: schedule.tsx header comment corrected.

NO BUG FOUND
- new-recipe.tsx: save falls back to /food/meals; the back button uses goBackOrHome.
- gym/session.tsx: line 465 is the save, which deliberately stays open at the root; back uses goBackOrHome; the picker close replaces to the Gym tab.

DECISIONS
- The saved-food create is queued even though the backend ignores Idempotency-Key, because a lost dish is worse than a rare duplicate.
- Three render tests that pinned the old api.savedFoods.create transport were changed to mock the queue.
- In freeze.render.test, the "1 freeze enabled" fixture now sets last_gym_date to yesterday.
- Tests that pinned the removed offset were deleted.

BLOCKED ON ISA
- Saved-food create idempotency (needs a migration, including hosted Supabase).
- Quick add staying open after a successful log with nothing behind it.
- A recipe saved with nothing behind: recipes list or Food tab?
- The freeze sheet gives no reason when Done is off.
- Carried over: es and fr gym.freeze.failed; freezing offline; unitKg always says kg; weight with no unit; leave-alert Save; plannedSetsWeight space; bodyweight volume; deleting workouts; the hosted unit migrations.

SPOTTED, NOT FIXED
- An offline schedule save is rolled back, not queued (recommended next).
- goBackOrHome (GlassButtons.tsx), log-session.tsx and muscles.tsx repeat closeOrFallback.
- freezeDate and frozenDates both store the freeze day.
- sendSavedDelete and sendDelete are near copies.
- editSavedFood is local only.
- log-session.tsx line 74 stores the English fallback 'Exercise'.
- createTemplate has no idempotency key.
- 65 old .bak files sit in /tmp.

GOTCHAS
- Never run git; read .git/HEAD. Node 22 is at ~/.nvm/versions/node/v22.23.5/bin.
- Jest: --ci inside a perl alarm, TZ=Australia/Adelaide, never -u, never prettier --write. Use ${=VAR} for file lists in zsh.
- When proving a date fix, shift with addDays(todayISO()). A UTC "tomorrow" can equal today in Adelaide.
- jest.mock factories can only reference variables named mock*.

NEXT
Queue offline schedule saves in src/app/gym/schedule.tsx. The next checkpoint is due at round 1381.