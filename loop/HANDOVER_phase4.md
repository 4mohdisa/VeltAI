HANDOVER: loop/phase4, rounds 602 to 618

ROWS
- Row 41 is now BUILT, with "owner check pending" (round 606). Strava is complete. The WHOOP and Apple Health official artwork is parked in OWNER_CHECKS_phase4.md line 271.
- Rows 20 (owner check pending), 36, 39 and 42 were already BUILT; no change.
- Row 31 soak: the counter is 0 after the round 618 bug fix.
- Nothing is in progress.

BUILT THIS SESSION
- Settings (src/app/profile/index.tsx): an unknown streak shows a dash, never 0. The screen restarts on an account change (keyed on queueAccount).
- StreakCounter: an unknown streak (null) shows a dash and reads "Streak not available yet" (key gym.streakUnavailable, en only, on ENGLISH_ONLY).
- Streak detail (src/app/gym/streak.tsx): the "couldn't load" notice now shows above stored numbers when a read fails.
- Notifications list: switches and the quiet hours row are disabled until saved settings load, and saves are blocked meanwhile. SettingsList link rows now honour disabled.
- Photo capture (src/app/food/photo-capture.tsx): keyed on queueSession, so photos taken by one account are cleared on a switch or sign-out.
- Last full run (round 613): tsc 0 errors; Jest 756 of 756 suites, 6,204 of 6,204 tests. Round 618 then added one test file.

FILES
src/app/profile/index.tsx, src/app/gym/streak.tsx, src/components/domain/StreakCounter.tsx, src/components/domain/NotificationSettingsList.tsx, src/components/display/SettingsList.tsx, src/app/food/photo-capture.tsx, src/__tests__/localeParity.test.ts (ENGLISH_ONLY), loop/SOAK_READ_phase4.md.

DECISIONS
- Account reset uses the inline wrapper keyed on useSyncExternalStore(subscribe, ...), with no shared helper. Settings keys on queueAccount, not the session, so the sign-out purge doesn't start a read. Photo capture keys on queueSession, as Quick add does.
- The streak detail notice leaves while Try again reads and returns on failure, matching Settings and profileKeepsGymStats.render.test.tsx. The item is closed.
- New strings go in en only and are listed on ENGLISH_ONLY (Isa's 25 Nov override).

GOTCHAS
- Node 22 is at ~/.nvm/versions/node/v22.23.5/bin; set TZ=Australia/Adelaide; put --selectProjects before --ci; zsh needs an array for several paths.
- Keying a screen remounts it, so a test that holds a node across an account switch must look it up again (this broke profileExportAccount in round 609).
- Dev builds reset the gym store to a mock seed, not zeros.
- After a shared-component change, run the full suite, not only the changed files.
- Run no git commands; the loop handles git.

NEEDS ISA
- The visible "day streak" caption under a dash.
- The calendar icon shared by "Thinking of leaving" and Weekly summary.
- WHOOP terms and the Apple artwork licence.
- Plus the earlier list: Apple Health read scope, reminders on by default, kJ preference.

NOT FIXED
- The screen reader reads an unknown Settings stat as "em dash, Longest".
- No busy indicator while Try again reads, on either streak screen.
- src/app/food/label-scan.tsx may keep a captured photo across an account switch; unchecked.
- OWNER_CHECKS_phase4.md lines 269 to 271 overlap.

NEXT
Soak the next file in sorted order: src/app/food/quick-add.tsx.