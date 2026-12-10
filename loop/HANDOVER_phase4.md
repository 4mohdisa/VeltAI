HANDOVER: loop/phase4, rounds 584 to 601

ROWS
- BUILT: 20 (owner check pending), 36, 39, 42. No row changed status this session.
- Row 41: PARTIAL. Strava is complete; WHOOP and Apple Health official artwork wait on Isa.
- Row 31 soak: counter reset to 0 by the round 598 fix. Rounds 600 and 601 were clean, so 2 of 10 if the manager counts both.
- Nothing is in progress.

BUILT THIS SESSION
- Settings (src/app/profile/index.tsx): Apple Health row uses link-outline; "Thinking of leaving" row uses calendar-outline. No heart icon remains.
- Account switch reset added to src/app/food/new-recipe.tsx and src/app/food/quick-add.tsx.
- Apple Health race fixed in src/lib/health/index.ts: setAppleHealth leaves the setting off if the session changed while the permission sheet was open.
- New tests: quickAddAccountSwitch and goalsLogWeightAccountSwitch (src/__tests__/render/), plus new cases in settingsAppleHealth, recipeCreate and src/lib/health/index.test.ts.
- OWNER_CHECKS_phase4.md line 270: heart question closed, Apple Health artwork check kept.

CHECKED CLEAN, NO CHANGE
- Log weight (src/app/profile/goals.tsx), src/app/gym/exercise-progress.tsx, src/app/food/history.tsx, src/app/profile/integrations.tsx, src/components/domain/NotificationSettingsList.tsx.

LAST CHECKS
- Round 599: tsc 0 errors; Jest 754 suites, 6,198 tests, all passing. Round 601: tsc 0 errors.
- Round 596: Go race, 50 packages ok.

DECISIONS
- Account switch uses the inline wrapper keyed on useSyncExternalStore(subscribe, queueSession), with no shared helper. Plain functions compare queueSession() before and after, because a hook cannot be used there.
- A late answer after a session change is dropped silently, so the next account sees no error it did not cause.
- Tests that pinned the old "Save ready again for the next account" behaviour were replaced.

GOTCHAS
- Node 22 at ~/.nvm/versions/node/v22.23.5/bin, TZ=Australia/Adelaide; --selectProjects before --ci; zsh needs an array for several paths.
- Go tests need LUME_TEST_DATABASE_URL set on the command line (local lume_test_local database); it is not in the loop shell.
- Never toEqual or toBeUndefined on render nodes; compare booleans, counts or strings.
- quickAdd.render.test.tsx mocks subscribe, so the wrapper never re-keys in that file.
- The manager owns loop/NOTES_phase4.md and loop/DECISIONS_LOG.md.

NEEDS ISA
- Apple Health read scope: steps only, or the four types read now.
- Reminder switches are on by default; only iOS permission holds notifications back.
- A failed first streak read shows zeros, not dashes (Settings); history shows 0 kcal for unlogged days.
- kJ preference is ignored where formatCalories is used.

NOT FIXED
- loop/NOTES_phase4.md still lists the leaving row heart as open.
- "Thinking of leaving" and Weekly summary share the calendar icon.
- Notifications list briefly shows defaults before saved settings load.
- Strava connect button has no busy spinner; no Strava or WHOOP logo seen on a device.
- Whether the kg/lb preference resets on account switch is unchecked.

NEXT
Continue the soak with the next file in the manager's list.