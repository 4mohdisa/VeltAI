# Lume Loop Notes: Phase 4 (round 1354 next)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Max 5 numbered steps per prompt. Every prompt names loop/phase4 and ends DONE, CHECKED, BLOCKED, NEXT.

## Checkpoint
1350 (clean): tsc 0; Jest 550 suites, 4,866 tests, 10 snapshots; Go -race 50 ok; lint 0.
Next scheduled checkpoint at 1365.

## Row 31 exit
Clean rounds since last bug: 0 of 10 (last bug 1351: gym seedOf took plan weight unit; fixed in src/app/gym/session.tsx).
Not counted: gate, render, closing-check, sweep, no-change, refactor, wording, checkpoint, follow-up, read-only, rejected prompt rounds.
Counted: bug rounds.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL.

## Code notes
Owner guard: src/lib/ownerGuard.ts.
402 paywall: onePaywallAtATime in src/lib/billing/upgradePrompt.ts. Restore: oneRestoreAtATime in src/lib/billing/restoreGuard.ts. Push guard: usePushOnce in src/lib/nav.ts.
Unit constants: LB_TO_KG and INCH_TO_CM in src/lib/units.ts. Go: energy.LbToKg and energy.InchToCm.
Decimal entry: NumberEntryBar sanitise. Whole-number mode: comma is a thousands separator.
Height: app sends cm only; server reads 'in' only.
Body units: onboarding and PUT /api/goals refuse unknown units. Migration 20261205000001.
Gym units: gym routes refuse units other than kg or lb (empty included). Migration 20261205000002.
Gym seedOf: weight from last session carries its unit; no unit means user's weight unit.
Gym leave alert and Finish status check: src/app/gym/session.tsx (log-session.tsx has neither).

## Loop queue
Now: 1354 bug hunt on save path in src/app/gym/log-session.tsx (save(), saving ref, celebration, navigation).
Then: 1365 checkpoint.
Later: small Jest test pinning LB_TO_KG and INCH_TO_CM, plus Go LbToKg and InchToCm test (refactor, does not count).
Later: Go 'active' activity level vs app ActivityLevel (Isa decision 8).
Later: stored muscle totals stay mixed kg and lb until rebuilt (server).
Later: food log save path hunt.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Hosted migrations 20261205000001 and 20261205000002: run the check query in OWNER_CHECKS_phase4.md section 6 first, then apply.
5. Project Prettier config.
6. Approve removing unused settings.privacyDetails.exportSubject from en, es and fr.
7. Name the screen and button for the save-before-confirm food bug, if still seen.
8. Decide Go 'active' (1.725) activity level: add to app or remove from Go.
9. Confirm paste readings: '1,234.5' gives 1234.5; '0,500' gives 0.5; '1.234,5' gives 1234.5; '1.234' stays 1.234; '12.345,678' refused at the 6 character cap.
10. Decide the comma in whole-number mode.
11. Decide the lb label for the gym value box, and whether muscle volume numbers get a unit label.
12. Decide bodyweight reps in /gym/muscles volume: a keep, or b count as 0.
13. Approve es and fr edit for plannedSetsWeight (space before unit).
14. Confirm ownerGuard clears its mark when a run ends.
15. Decide what a weight with no unit means: kg (log-session, TodayCard, server) or the user's weight unit (gym session.tsx).
16. Decide gym leave alert Save when the status read fails: a stay with load-failed notice and Try again (current, safe), b save and leave (skips already-logged confirm, may make a second session), c leave without saving (loses workout).

## Blocked on Isa (do not retry)
Gym value box always says kg (gymSession.unitKg). Needs an en only key.
Comma in whole-number mode gives 125 for '12,5'. Product call.
Muscle volume unit label (lb key).
Bodyweight reps in /gym/muscles volume (option a or b).
es and fr plannedSetsWeight have no space before unit.
Weight with no unit: kg or user's unit (see NEXT 15).
Gym leave alert status-read failure (see NEXT 16).

## Not fixed (spotted)
units.ts: LB_PER_KG 2.2046226218 (display) and LB_TO_KG 0.453592 (stored) are not exact reciprocals.
Expo export. Plan uses UTC when zone unreadable. Many files fail prettier --check. Saved food and streak freezes bypass queue. Stale comment in gymStreakStripFootnote.render.test.tsx. settings.privacyDetails.exportSubject unused. Save-before-confirm food bug: no repro. Recents on recipe screen only cover selected day. Lb celebration shows one decimal, kg whole kg. Shared expo-router mock in render/setup.ts has no useNavigation. Go 'active' not in app ActivityLevel. Muscle volume: bodyweight reps count as weight 1 on server only. Stored mixed-unit muscle totals wrong until rebuilt. 76 suites print console output. detail.tsx active flag has no provable test (leave it). planned_weight_unit is on template_exercises, not gym_exercises. HANDOVER has no NEXT section. /tmp has about 65 old .bak files (not ours, leave alone).

## Parked
Gym leave alert Save ignored during Finish check: not a real bug (1352), no test kept. Detail sheet active flag test (cannot prove). Row 23 simulator runs. Nested RN-screens dedupe. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). es and fr text, null quiet hours, 0 kcal rule, formatGrams, server limits, 403 source. restore and useExportShare build the same busy and stale guard.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Stale data: check queueSession() === session before any toast or navigation after a write. Double tap guard: ownerGuard. Whole-number mode reads a comma as a thousands separator. A test importing React Native must be *.render.test.tsx. Tests go in src/__tests__, never src/app. Jev signals advisory only. Unsent saves after expired session kept and sent after sign in; cleared only if a different account signs in. Refactors do not count toward Row 31 exit. Bodyweight reps in muscle volume stay weight 1 (volumeNote copy). Bug rounds count toward exit. Repeated report on one task: park and move on. Server refuses unknown body and gym units. kgPerLb 0.45359237 in gym/schedule.go kept on purpose. Go constants live in energy. Prompts max 5 numbered steps. 1350: gym save and finish bug hunt. 1351: gym seedOf uses last session's unit, else user's weight unit. 1352: leave-alert item not real; moved to status read failure path in session.tsx. 1353: leave-alert status-read failure is Isa's call (NEXT 16), test deleted, parked.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci only, inside perl alarm, never -u, TZ Australia/Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable, use -count=1. lume_test_local has no migrations applied. Source-grep tests break on refactors. Prove each new test by removing its fix first. Clear Linking.openURL spy before asserting. zsh: use ${=VAR} to split lists.

LATEST CLAUDE CODE REPORT (1353): no fix. Leave-alert Save during failed status read needs Isa's decision (options a, b, c). Test written, failed as expected, then deleted. tsc 0; gymSession* 13 of 13 suites green. Spotted: /tmp .bak files, left alone. Next suggested: bug hunt on log-session.tsx save path.

LATEST HANDOVER SUMMARY: rounds 1330 to 1347. Unit constants, onboarding and gym unit checks, barcode mounted ref, onePaywallAtATime. Last checkpoint 1338 green.

JEV: run 58% (advisory). Last task clean 77%. Risk 1.5 of 2. Jev suggested ask; not used (no-ask rule). Chose the bug hunt that counts toward exit.
