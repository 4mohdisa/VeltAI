HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt), rounds 1262 to 1278

STATUS
No PHASE4_ROWS.md row was newly built. Row 31 stays PARTIAL. Its note has lines up to 1277: 1262, 1263, 1265, 1266, the export helper, checkpoint 1275, 1276 (no bug found) and the 1277 gate. Round 1278 has no line because that prompt did not ask for one. Nothing is in progress.

BUILT
- 1262 and 1265: every Profile settings row, including "Thinking of leaving", opens with usePushOnce (src/app/profile/index.tsx).
- 1263 and 1266: restore() shows its toast only if queueSession() is unchanged when the restore finishes. The busy flag restoringIn is keyed by session. Tests: profileExportAccount.render.test.tsx.
- Export helper: src/lib/exportShare.ts useExportShare() is used by profile/index.tsx and profile/privacy.tsx. Its share subject is settings.exportTitle. Signed out, it sends no request and shows the existing sessionExpiredToast. Test: exportShare.render.test.tsx.
- 1273: log-session.tsx save has a saving ref (same-frame double tap). Test: gymLogSheetGuard.render.test.tsx.
- 1274: gym/session.tsx finishWorkout returns while leavingRef is set, so a double tap no longer opens the "already logged" sheet. Test: gymSessionSameDay.render.test.tsx.
- 1278: src/lib/onboarding/goalProperties.test.ts, seeded property tests on the calorie floor. All pass, no bug.

LAST CHECKPOINT (1275)
tsc 0 errors. Jest 537 of 537 suites, 4,751 of 4,751 tests, 10 snapshots. Go -race 49 packages ok. Round 1278 added 4 tests that the full suite has not run yet.

DECISIONS
- Screens refuse a goal below the floor (clampCalories(x) !== x). The store's clampCalories only raises as a backstop.
- The save-before-confirm food bug was not found. No SaveFood component exists, and the one-tap adds have no confirm step by design.
- Tests that open Profile must use the shared expo-router mock in render/setup.ts. A local requireActual mock breaks useFocusEffect.

GOTCHAS
- Read the branch from .git/HEAD. Never run git (read-only git status only if a prompt allows it).
- Node 22 is at ~/.nvm/versions/node/v22.23.5/bin.
- Jest: --ci, inside a perl alarm, never -u. No prettier --write.
- Go needs LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable. The ai_live tests skip without their opt-in flag.
- Prove each new test by removing the fix for a moment. The 1274 test first passed without its guard.

SPOTTED, NOT FIXED
- settings.privacyDetails.exportSubject is unused in en, es and fr. Removing it needs Isa's OK.
- On a root-opened /gym/session, a same-frame second Finish tap can still open the "already logged" sheet.
- Go's activity table has "active" (1.725), which the app's type lacks.
- Recents only cover the selected day.
- The food save-before-confirm report needs a screen name from Isa.

NEXT
Add a Go test that DeriveGoals matches the app's deriveTargets for the same seeded inputs, then run the full Jest suite.