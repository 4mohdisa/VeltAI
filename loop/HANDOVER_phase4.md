HANDOVER: loop/phase4 (repo folder LumeAI), rounds 680 to 697

ROWS
Rows 36, 39, 41 and 42 are BUILT in PHASE4_ROWS.md. Row 39 gained a fix: bodyWeightPoints drops any weight outside 30 to 300 kg. Row 41 is BUILT on Isa's instruction with the WHOOP and Apple Health artwork parked as owner checks. Nothing is in progress.

SOAK (Row 31)
Counter is 0 after round 697. Fixes this session:
- 685 Food tab: scan feedback prompt takes one rating; a double Discard reports once (deleteFoodItem now returns a boolean).
- 686 Settings: one Sign out confirm at a time.
- 689 Privacy: the AI switch takes one flip per account (ownerGuard).
- 690 Leaving: Manage subscription opens once (ownerGuard).
- 696 Settings streak: useHydration refuses a refetch while a refetch runs; LoadFailedNotice has a busy prop with a spinner.
- 697 Food tab: ScanReviewCard rename uses usePushOnce; the insights error has Retry.
Clean: Preferences (687), Strava connect (693), streak Try again (695).
Last full run, round 696: tsc 0 errors, Jest 776 of 776 suites and 6,313 of 6,313 tests. Round 697 added one test file and changed three source files since, so a checkpoint is due.

FILES
- loop/SOAK_READ_phase4.md (append only), loop/NOTES_phase4.md, OWNER_CHECKS_phase4.md.
- src/lib/data/hooks.ts (useHydration), src/lib/ownerGuard.ts, src/lib/nav.ts (usePushOnce).
- src/components/display/LoadFailedNotice.tsx, src/components/ai/AnomalyBanner.tsx, src/components/food/scan/ScanReviewCard.tsx.

DECISIONS
- The useHydration guard covers a refetch over a refetch only. Covering the read on mount made pull to refresh do nothing over a slow first read.
- While the streak reads again, Try again is hidden, not disabled, because the existing test requires the failed notice to leave.
- Same-frame guards use ownerGuard per account or session, so another account is never blocked.
- No new strings were added; the spinner reuses dashboard.streakLoading.

GOTCHAS
- Node 22 at ~/.nvm/versions/node/v22.23.5/bin, TZ=Australia/Adelaide, Jest with --selectProjects node render --ci.
- No git commands; read .git/HEAD to confirm the branch.
- Run the full suite after any shared hook change.
- Counting render nodes by accessibilityLabel finds two per button.
- A prompt once named the repo VeltAI; only LumeAI exists.

NOT FIXED
- The spinner row is checked in Jest only; VoiceOver may read "Loading your streak" twice.
- Closing the anomaly banner twice in one frame sends each dismiss twice (untested).
- The Manage subscription guard is repeated in subscription.tsx and leaving.tsx.
- Two English Privacy strings carry an em dash.
- The lb range message says 66 lb, which is refused.
- WHOOP sessions have no source label.
- Keep my plan and Not now can go back twice (on Isa's list).
- A search result's plus logs twice on a double tap (on Isa's list).

NEXT
Give src/app/gym/streak.tsx and the other LoadFailedNotice users the busy state, then run a full checkpoint.