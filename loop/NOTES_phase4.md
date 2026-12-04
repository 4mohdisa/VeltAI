# Lume Loop Notes: Phase 4 (round 1331 running, checkpoint)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts: one screen or component, up to 5 numbered steps. Every prompt names loop/phase4 and ends DONE, CHECKED, BLOCKED, NEXT.

## Checkpoint
Last full checkpoint 1319 green: tsc 0; Jest 549 suites, 4,839 tests, 10 snapshots; Go -race 50 packages ok. Lint clean at 1314.
Running now: 1331 checkpoint (tsc, full Jest --ci, no file changes).
Due next: 1332 Go -race ./... and lint.

## Row 31 exit
Clean rounds since last bug: 0 of 10 (last bug 1326: paywall Subscribe and Restore double tap and stale account). 1324 to 1329 are bug fix rounds and are not counted as clean. 1328 was rejected before it ran and is not counted.
Not counted: gate, render, closing-check, sweep, no-change, refactor, wording, checkpoint, follow-up, read-only, rejected prompt rounds.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL.

## Code notes
Owner guard: src/lib/ownerGuard.ts, ownerGuard(current) returns a once per owner mark plus isCurrent(). Used by useExportShare (src/lib/exportShare.ts), subscription.tsx (manage, restore), onboarding/paywall.tsx (Subscribe as oncePerPurchase) and profile/index.tsx restore.
402 paywall: onePaywallAtATime = ownerGuard(queueSession) in src/lib/billing/upgradePrompt.ts (1327, exported 1328). Callers: scan.ts, aiBrain.ts, label-scan.tsx, and See plans in subscription.tsx (1329, onceForPaywall removed 1330).
Shared restore guard: oneRestoreAtATime in src/lib/billing/restoreGuard.ts.
Push guard: usePushOnce in src/lib/nav.ts. Gym session: seedOf(row), inputFor(unit), unitOf(values, weightUnit) in src/app/gym/session.tsx.
Muscle volume: backend sums in kg (weight missing = 1.0). App converts with kgToDisplay.
Formatting: -0 guarded with || 0. Property test in src/__tests__/unitsSigned.properties.test.ts.
Decimal entry: NumberEntryBar sanitise. Whole-number mode: comma is a thousands separator. Decimal mode: comma is a thousands separator only if the whole text is grouped in thousands (1315). Point-grouped with decimal comma: points dropped (1317).

## Loop queue
1331 (running): full checkpoint, tsc and full Jest --ci, no file changes.
1332: Go -race ./... and lint checkpoint.
Later: mutation proof of bodyFromOnboarding unit-path tests (1312); add lb, in, null unit, null value cases.
Later: fold 0.453592 and 2.54 literals onto shared constants.
Later: Go 'active' activity level vs app ActivityLevel (Isa decision 7).
Later: weight_unit has no check constraint (migration).
Later: stored muscle totals stay mixed kg and lb until rebuilt (server side).

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Project Prettier config.
5. Approve removing unused settings.privacyDetails.exportSubject from en, es and fr.
6. Name the screen and button for the save-before-confirm food bug, if still seen.
7. Decide Go 'active' (1.725) activity level: add to app or remove from Go.
8. Confirm 1315 and 1317 readings: '1,234.5' gives 1234.5; '0,500' gives 0.5; '1.234,5' gives 1234.5; '1.234' stays 1.234; '12.345,678' is refused at the 6 character cap.
9. Decide the comma in whole-number mode.
10. Decide the lb label for the gym value box, and whether muscle volume numbers get a unit label.
11. Decide bodyweight reps in /gym/muscles volume: a keep, or b count as 0 (with volumeNote copy and a backend change).
12. Approve es and fr edit for plannedSetsWeight (space before unit).
13. Confirm ownerGuard clears its mark when a run ends (as both old guards do), not stays set.

## Blocked on Isa (do not retry)
Gym value box always says kg (gymSession.unitKg). Needs an en only key.
Comma in whole-number mode gives 125 for '12,5'. Product call.
Muscle volume unit label (lb key). Same question as the value box.
Bodyweight reps in /gym/muscles volume (option a or b).
es and fr plannedSetsWeight have no space before unit. Needs Isa's OK.

## Not fixed (spotted)
Expo export. Plan uses UTC when zone unreadable. Many files fail prettier --check. Closing scanner during barcode lookup can open detail sheet. Saved food and streak freezes bypass queue. Stale comment in gymStreakStripFootnote.render.test.tsx. settings.privacyDetails.exportSubject unused. Save-before-confirm food bug: no repro. Recents on recipe screen only cover selected day. Lb celebration shows one decimal, kg whole kg. Shared expo-router mock in render/setup.ts has no useNavigation. Go 'active' not in app ActivityLevel. Five rounded 0.453592 literals in backend. weight_unit has no check constraint. Muscle volume: bodyweight reps count as weight 1 on server only. Stored mixed-unit muscle totals wrong until rebuilt. 76 suites print console output. hooks.ts bodyFromOnboarding converts inches with its own 2.54. HeightUnit 'ftin' in app vs server 'in'. A same-frame second Finish tap can still open the 'already logged' sheet (harmless). restore and useExportShare each build the same busy and stale guard.

## Parked
Row 23 simulator runs. Nested RN-screens dedupe. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). es and fr text, null quiet hours, 0 kcal rule, formatGrams, server limits, 403 source. About 60 old /tmp/*.bak files (not ours, leave alone).

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Stale data: check queueSession() === session before any toast or navigation after a write. Double tap guard: ownerGuard (src/lib/ownerGuard.ts). Whole-number mode reads a comma as a thousands separator. Decimal mode rules as in Code notes. A test importing React Native must be *.render.test.tsx. Tests go in src/__tests__, never src/app. Jev signals advisory only. Unsent saves after expired session are kept and sent after sign in; cleared only if a different account signs in. Refactors do not count toward the Row 31 exit. Bodyweight reps in muscle volume stay weight 1 (volumeNote copy). Refactors split per component. Bug rounds count toward the exit. Prompts: one screen or component, up to 5 steps. Round 1323 subscription fix kept. Round 1324 shared restore guard kept. Round 1325 seePlans guard kept. Round 1326 onboarding paywall guards kept. Round 1327 402 paywall guard kept. Round 1329 See plans runs inside onePaywallAtATime kept. Round 1330 onceForPaywall removal kept.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci only, inside perl alarm, never -u, TZ Australia/Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable. Source-grep tests break on refactors. Prove each new test by removing its fix first. zsh does not split $vars; pipe file lists into while read. Clear Linking.openURL spy before asserting.