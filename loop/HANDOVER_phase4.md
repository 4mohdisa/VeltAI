HANDOVER: loop/phase4, rounds 634 to 648

ROWS
No row in PHASE4_ROWS.md changed state. All work was Row 31 soak. Rows 20 and 41 stay BUILT, with the owner check pending. Rows 36, 39 and 42 stay BUILT. The soak counter is 0 after the round 647 fix. Nothing is in progress.

BUILT THIS SESSION (each fix test first)
- gym/schedule.tsx: rowFor takes a chosen day's workout from the current templates list, so a renamed workout shows its new name. Test: gymScheduleRenamedWorkout.
- onboarding/activity.tsx, goal.tsx, body-type.tsx: the auto-advance pick uses usePushOnce instead of navigate. Under Reduce Motion a double tap had pushed the next step twice. Tests: onboarding{Activity,Goal,BodyType}DoublePush.render.test.tsx.
- Soaked clean: muscles, new-template, session, templates, insights, index, legal/privacy, legal/terms, onboarding/_layout.
- Checkpoint (round 648): tsc 0 errors. Jest passed 763 of 763 suites and 6,220 of 6,220 tests. All 6 insights test files passed.

FILES
src/lib/nav.ts (navigate is a plain push; usePushOnce re-arms on focus), the screens above, src/__tests__/render/, loop/SOAK_READ_phase4.md.

DECISIONS
- A double push is fixed with the existing usePushOnce, not a new helper.
- A schedule choice keeps its override so an offline queued choice still shows; only its template is re-read.
- Unknown figures use figureText and isKnownFigure from src/lib/food/detailSubject.ts (en dash).

GOTCHAS
- Node 22 lives at ~/.nvm/versions/node/v22.23.5/bin. Set TZ=Australia/Adelaide. Run Jest as --selectProjects node render --ci with exact paths.
- There is no Prettier config, so use ESLint only.
- No git: check changes with a /tmp marker and find -newer.
- The global render setup mocks expo-router, and its useFocusEffect runs only on mount. To test a re-arm, capture focus callbacks in a local mock (see the BodyType test).
- Rest-day label on the schedule row: "rest day" (gymSchedule.restDay), not "Rest day".
- Edit the soak log only by appending, unless a task names a line.

NOT FIXED
- training-days.tsx:40: Continue calls navigate with no guard, so a double tap may push Cuisine twice. Other navigate callers may share this.
- session.tsx:161: an unknown planned sets or reps shows "?".
- Em dashes where figureText gives an en dash: session.tsx:412, new-template.tsx:40-41, exercise-progress, log-session.
- new-template.tsx:43: a weight with no unit shows "kg".
- A schedule day set to a deleted workout keeps the old copy until the screen remounts.
- Insights: a failed dismiss comes back on the next read.
- The entry gate spinner has no screen reader label.
- Carried over: the freeze sheet's "0-day streak"; history.tsx indent; muscle names are English in every language; OWNER_CHECKS_phase4.md lines 269 to 271 overlap.

NEEDS ISA
Unchanged: the "day streak" caption, the calendar icon, the WHOOP terms and Apple artwork licence, the Apple Health scope, reminders on by default, the kJ preference.

NEXT
Soak src/app/onboarding/training-days.tsx. If the Continue double push is confirmed, write a failing test first, then switch it to usePushOnce. Then the remaining onboarding screens.