HANDOVER: loop/phase4, rounds 363 to 378

ROWS
Row 42 is BUILT (onboarding Continue gate). Row 36 is BUILT for the Settings Cuisines sheet and the PNG re-export. Custom goal persistence (follow-up 2e) is BUILT. Row 31 is still in soak; round 378 found no bug. Nothing is in progress. I did not edit PHASE4_ROWS.md.

BUILT (each with a test that failed on the old code)
- src/app/dashboard/week.tsx, src/app/energy.tsx, src/app/dashboard/training.tsx: skeleton, not load failure, while re-reading after 7 or more days away.
- src/app/(tabs)/index.tsx: energy cards hold the last week through a failed refresh and across midnight; streak and macro flags reset on account change.
- src/app/profile/goals.tsx, src/lib/settings/store.ts: custom targets kept through Recommended and back (customGoalsSet). They are saved per account as lume.customGoals.<account id> with the goal mode, and restored from src/lib/data/session.ts.
- src/app/onboarding/measurements.tsx: Continue disabled until age, height and weight are valid; a hint names the blank ones.
- src/components/onboarding/cuisines.ts, src/app/profile/preferences.tsx: clay image cards in the Cuisines sheet; emoji removed.
- assets/onboarding/*.png: 40 files re-exported from the 1024 px originals.
- Two test files no longer leave a fetch hanging (worker warning).

LAST FULL CHECKPOINT (round 377)
tsc 0 errors. Jest 722 suites, 5,934 tests, no worker warning. Go race: 50 packages ok, no races.

DECISIONS
- Screen-only fixes; shared hooks unchanged.
- Restore runs in session.ts, not ClerkBridge, so it follows the account-switch reset.
- Goal mode is saved with the numbers, or a restart falls back to Recommended.
- PNG crop uses alpha above 8; alpha above 0 made @2x and @3x disagree.
- Originals are not kept in assets/onboarding/_raw: the size test counts that folder.
- New strings are en only, on ENGLISH_ONLY.

GOTCHAS
- jest --selectProjects swallows file paths that follow it; put --ci after it.
- The queue's __resetForTests clears all subscribers, including session.ts.
- zsh aborts a command on an unmatched glob.

FOR ISA
- Confirm saving the goal mode.
- Should sex and target weight join the Continue gate?
- Look on a device: larger clay images; Cuisines sheet height (BottomSheet does not scroll).
- Today shows the last good figures after a failed refresh with no notice.

NOT FIXED
- src/app/onboarding/cuisine.tsx keeps its own image map.
- Older measurement tests press a disabled Continue through its handler.
- The worker warning appeared on a 77-suite subset in round 369, untraced.
- Net uses a plain hyphen for VoiceOver.
- Remove "history.tsx labels stale past midnight" from the Not fixed list; it is already fixed.

NEXT
Row 31 bug hunt on a screen not yet read.