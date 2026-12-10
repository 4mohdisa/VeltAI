HANDOVER: loop/phase4, rounds 649 to 663

ROWS
No row in PHASE4_ROWS.md changed state. All work was the Row 31 soak. Rows 20 and 41 stay BUILT, with your check pending. Rows 36, 39 and 42 stay BUILT. Round 662 fixed a bug, so the soak counter reset to 0. Round 663 was clean; I didn't track the counter in it, but by the usual rule it is now 1. Nothing is in progress.

BUILT (each fix test first)
Unguarded tap pushes switched from navigate to usePushOnce, with one DoublePush test per screen:
- onboarding/training-days, measurements, dietary, cuisine and preview.
- targets: Accept and Go back. The hook sits above the early return.
- index (Welcome): Get Started and Sign in.
- signup: the dev fallback (no Clerk key) only.
Clean on soak: paywall.tsx.
Last full run, round 661: tsc 0 errors, Jest 770 of 770 suites and 6,236 of 6,236 tests, exit 0. Since then, signup.tsx (round 662) and one new test changed, and the full suite has not run.

FILES
src/lib/nav.ts (usePushOnce re-arms on focus), src/app/onboarding/*.tsx, src/__tests__/render/onboarding*DoublePush.render.test.tsx, loop/SOAK_READ_phase4.md (append only).

DECISIONS
- A double push is fixed with the existing usePushOnce. No new helper.
- One hook can guard several buttons on a screen, because only one push should win per visit.
- Paywall needs no change. ownerGuard and oneRestoreAtATime refuse a second tap even in the same frame.

GOTCHAS
- Node 22 lives at ~/.nvm/versions/node/v22.23.5/bin. Set TZ=Australia/Adelaide. Run Jest as --selectProjects node render --ci with exact paths.
- In zsh, an unquoted variable holding several paths becomes one argument. Use a glob or an array.
- A test that mocks expo-router locally must define useFocusEffect once its screen uses usePushOnce. Without it, the test fails with "useFocusEffect is not a function".
- A test rendering a screen that imports @clerk/clerk-expo must mock it, or Jest never exits. Copy the mock from onboardingIndex.render.test.tsx.
- Targets tests need a SafeAreaProvider wrapper.
- find -newer: also skip ./.git itself. Its mtime changes from outside the loop.
- No git. Use ESLint only; there is no Prettier config.

NOT FIXED
- signup.tsx, Clerk path: Send code, Verify, Resend and the Apple and Google buttons block a second tap only through the busy state. A tap in the same frame can call Clerk twice. A fix needs a ref guard or ownerGuard; that is your decision.
- paywall.tsx, retryPlans: no alive guard. A double tap reads the offerings twice, and the earlier answer could land last.
- Carried over: session.tsx:161 shows "?" for an unknown planned figure; em dashes where figureText gives an en dash (session.tsx:412, new-template.tsx:40-41, exercise-progress, log-session); new-template.tsx:43 shows "kg" for a weight with no unit; a schedule day set to a deleted workout keeps its old copy; a failed Insights dismiss comes back on the next read; the entry gate spinner has no screen reader label; the freeze sheet's "0-day streak"; history.tsx indent; muscle names are English in every language; OWNER_CHECKS_phase4.md lines 269 to 271 overlap.

NEEDS ISA
Unchanged: the "day streak" caption, the calendar icon, the WHOOP terms and Apple artwork licence, the Apple Health scope, reminders on by default, the kJ preference. New: whether to guard the Clerk calls in signup.tsx.

NEXT
Run a full checkpoint (tsc and full Jest). The onboarding navigate soak is complete. Then soak the next screen group outside onboarding.