HANDOVER: loop/phase4, rounds 664 to 679

ROWS
Isa reopened rows 36, 39, 41 and 42 (8 Dec). Rows 42 (round 677) and 36 (round 679) are BUILT again; no app change was needed for either. Row 36 gained a test that fails if any image file is 60 KB or more. Rows 39 and 41 are still PARTIAL. Nothing is in progress.

SOAK (Row 31)
Counter is 0 after the round 676 fix. Fixes made:
- 665: signup.tsx Clerk calls guarded by an inFlight ref.
- 667: paywall retryPlans uses an alive ref and a read counter.
- 672: the Delete Account Cancel button.
- 673 and 674: GlassBackButton and GlassCloseButton take one tap per frame (pending ref, cleared by requestAnimationFrame).
- 676: the WorkoutsWeekCard, WeekEnergyCard, EnergyBalanceCard and ProfileAvatarButton pushes use usePushOnce.
Clean: profile/about, profile/index, profile/account.
Last full checkpoint, round 675: tsc 0 errors, Jest 773 of 773 suites and 6,251 of 6,251 tests. Round 676 changed 4 components and 3 tests since, so the full suite needs another run.

FILES
- PHASE4_ROWS.md and loop/SOAK_READ_phase4.md (append only).
- src/components/navigation/GlassButtons.tsx and src/lib/nav.ts (usePushOnce re-arms on focus).
- src/components/onboarding/OptionCard.tsx.
- src/__tests__/render/summaryOpenOnce, glassBackDoubleTap and settingsDeleteAccount render tests; src/__tests__/onboardingAssets.test.ts.

DECISIONS
- Back and Close re-arm on the next frame, not on focus or re-render. A back the screen cancels changes no focus, and a cancel by Alert causes no re-render.
- Push guards live in the shared components, so one fix covers every caller.
- New strings are English only, per Isa's 25 Nov override; CLAUDE.md still says en, es and fr.
- Row 36: I did not delete the git-ignored assets/onboarding/_raw copies, because scripts/trimOnboardingPng.js reads them. Isa to rule.

GOTCHAS
- Node 22 is at ~/.nvm/versions/node/v22.23.5/bin. Set TZ=Australia/Adelaide. Run Jest with --selectProjects node render --ci and exact paths.
- Any local expo-router mock needs useFocusEffect once a component uses usePushOnce.
- tabNavigation.test.ts greps the source text for pushOnce('/profile').
- zsh needs an array for several paths.
- Restoring a file after a mutation check makes find -newer list it.
- No git commands; the loop commits.

NOT FIXED
- The "Profile and settings" label in ProfileAvatarButton is hard-coded English.
- Today's plan shows 0 kcal for an unknown target (index.tsx:288).
- GlassBackButton and GlassCloseButton carry a duplicated guard.
- A double tap on gym quick-log shows the toast twice; it saves only once.
- A double tap spanning two frames on Delete Account can skip the "what gets deleted" step.
- The two Glass button fixes are checked in Jest only, never on a device.
- Carried over: session.tsx:161 shows "?"; em dashes appear where figureText gives an en dash; new-template.tsx:43 shows "kg" with no unit; a stale schedule copy for a deleted workout; a failed Insights dismiss comes back; the spinner has no screen reader label; the "0-day streak"; the history.tsx indent; muscle names are English; OWNER_CHECKS_phase4.md lines 269 to 271 overlap.

NEEDS ISA
The day streak caption, the calendar icon, the WHOOP terms and the Apple artwork licence, the Apple Health scope, reminders on by default, the kJ preference, the row 42 owner checks, and _raw deletion.

NEXT
Row 39 (items 1 to 4, test first), then row 41, then a full checkpoint, then the Food tab soak.