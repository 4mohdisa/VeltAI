HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt), rounds 1312 to 1328

STATUS
No PHASE4_ROWS.md row was newly built. Every row is BUILT, none EXACT; Row 31 stays PARTIAL. Nothing is in progress.
- Last full Jest run (1319): 549 suites, 4,839 tests, 10 snapshots, all passed. tsc 0 errors. Go -race ./...: 50 ok. Lint (1314): 0 findings.
- Tests added after 1319 (rounds 1322 to 1328) have only run in their own suites.

BUILT
- 1312: unit-path tests in src/__tests__/data/bodyFromOnboarding.test.ts.
- 1315 and 1317: sanitise in src/components/common/NumberEntryBar.tsx reads "1,234" and "1,234.5" as thousands, "1.234,5" as es-style, and "0,500" as 0.5. Recorded in DECISIONS.md.
- 1316: src/app/gym/session.tsx clears leavingRef in a useEffect on states, so a same-frame second Finish on the root route is refused.
- 1322: src/lib/ownerGuard.ts. ownerGuard(current) allows one run per owner; only the run that set the mark clears it; isCurrent() is passed to the run. src/lib/exportShare.ts uses it.
- 1323 to 1326: src/lib/billing/restoreGuard.ts exports oneRestoreAtATime. It is shared by the restore on Profile (src/app/profile/index.tsx), Subscription (src/app/profile/subscription.tsx) and the onboarding paywall (src/app/onboarding/paywall.tsx).
  - Subscription's Manage and See plans and the onboarding Subscribe each have a per-screen ownerGuard(queueSession).
- 1327 and 1328: onePaywallAtATime is exported from src/lib/billing/upgradePrompt.ts. It guards handleUpgradeRequired and also wraps See plans.

DECISIONS
- Guards are keyed by queueSession (export uses queueAccount) and clear when the run ends; never clearing would block a second legitimate run. Rounds that asked for "never cleared" kept the existing behaviour.
- Shared guard instances live in their own small modules, because about 10 tests mock @/lib/billing/purchases wholesale.
- Tests go in src/__tests__ or src/__tests__/render, never src/app.

BLOCKED ON ISA
- gymSession.unitKg always says kg, even beside a weight saved in lb.
- es and fr plannedSetsWeight still have no space before the unit.
- Bodyweight reps in muscle volume: keep them without the lb conversion, or count 0 and rewrite the copy.
- Confirm the paste readings ("1,234.5", "0,500", "12.345,678" refused at the 6-character cap) and guard clearing.

SPOTTED, NOT FIXED
- onceForPaywall in subscription.tsx is now redundant (next task).
- The 0.453592 and 2.54 literals; the app's 'ftin' versus the server's 'in'; weight_unit has no check constraint.
- Stored muscle totals stay mixed until the server rebuilds them; 76 suites print console output.

GOTCHAS
- Never run git; read the branch from .git/HEAD only. Node 22 is at ~/.nvm/versions/node/v22.23.5/bin.
- Run Jest with --ci in a perl alarm, TZ=Australia/Adelaide. Never -u, never prettier --write.
- Go needs LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable.
- Prove each new test by removing its fix, then delete the backup.
- The Linking.openURL spy in subscription.render.test.tsx keeps calls from earlier tests; clear it before asserting.

NEXT
Remove onceForPaywall from subscription.tsx, then run a full checkpoint (tsc, Jest, Go, lint).