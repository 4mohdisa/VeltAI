# Lume Loop Notes: Phase 4 (round 1358 next)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Max 5 numbered steps per prompt. Every prompt names loop/phase4 and ends DONE, CHECKED, BLOCKED, NEXT.

## Checkpoint
1350 clean: tsc 0; Jest 550 suites, 4,866 tests; Go -race 50 ok; lint 0. Next checkpoint 1365.

## Row 31 exit
Clean bug-free rounds: 4 of 10 (1354 log-session, 1355 new-template, 1356 schedule.tsx, 1357 templates.tsx). Last bug 1351 (gym seedOf unit, fixed).
Counted: bug hunt rounds. Not counted: gate, render, closing-check, refactor, wording, checkpoint, follow-up, read-only, rejected prompt rounds.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL. Simulator flows only in row 23 and soak rows.

## Code notes
Owner guard: src/lib/ownerGuard.ts. 402 paywall: onePaywallAtATime (src/lib/billing/upgradePrompt.ts). Restore: oneRestoreAtATime (src/lib/billing/restoreGuard.ts). Push guard: usePushOnce (src/lib/nav.ts).
Unit constants: LB_TO_KG, INCH_TO_CM in src/lib/units.ts. Go: energy.LbToKg, energy.InchToCm.
Server refuses unknown body and gym units. Migrations 20261205000001 and 20261205000002.
Gym seedOf: weight from last session carries its unit; none means user's weight unit.

## Loop queue
Now: 1358 bug hunt on src/app/gym/freeze.tsx (streak freeze: double spend, failed write, session check).
Then: 1365 checkpoint.
Later (refactor, not counted): Jest pin for LB_TO_KG and INCH_TO_CM; Go LbToKg and InchToCm test.
Later: Go 'active' activity level vs app ActivityLevel (Isa decision 8).
Later: food log save path hunt.
Later: createTemplate retry can duplicate a workout (no idempotency key). Server change, needs its own round.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Hosted migrations 20261205000001 and 20261205000002: run the check query in OWNER_CHECKS_phase4.md section 6 first, then apply.
5. Project Prettier config.
6. Approve removing unused settings.privacyDetails.exportSubject from en, es, fr.
7. Name the screen and button for the save-before-confirm food bug, if still seen.
8. Decide Go 'active' activity level: add to app or remove from Go.
9. Confirm paste readings: '1,234.5'=1234.5; '0,500'=0.5; '1.234,5'=1234.5; '1.234' stays 1.234; '12.345,678' refused at 6 chars.
10. Decide the comma in whole-number mode.
11. Decide the lb label for the gym value box, and muscle volume unit label.
12. Decide bodyweight reps in /gym/muscles volume: a keep, or b count as 0.
13. Approve es and fr edit for plannedSetsWeight (space before unit).
14. Confirm ownerGuard clears its mark when a run ends.
15. Decide what a weight with no unit means: kg or user's weight unit.
16. Decide gym leave alert Save when status read fails: a stay with notice (current), b save and leave, c leave without saving.
17. Decide whether launch needs a way to delete a workout (API and server support it; app has no control).

## Blocked on Isa (do not retry)
gymSession.unitKg always says kg (needs en only key). Comma in whole-number mode. Muscle volume unit label. Bodyweight reps in volume. es and fr plannedSetsWeight space. Weight with no unit. Gym leave alert status-read failure. Delete workout control.

## Not fixed (spotted)
units.ts: LB_PER_KG 2.2046226218 and LB_TO_KG 0.453592 not exact reciprocals. Expo export. Plan uses UTC when zone unreadable. Many files fail prettier --check. Saved food and streak freezes bypass queue. Stale comment in gymStreakStripFootnote.render.test.tsx. Recents on recipe screen only cover selected day. Lb celebration shows one decimal, kg whole kg. Shared expo-router mock in render/setup.ts has no useNavigation. Go 'active' not in app ActivityLevel. Stored mixed-unit muscle totals wrong until rebuilt. 76 suites print console output. log-session.tsx line 74 English fallback 'Exercise'. Celebration 'Nice' leaves sheet open when no screen behind it. planned_weight_unit is on template_exercises, not gym_exercises. schedule.tsx header comment (lines 3-4) says choice sticks on API failure; code rolls back. Schedule instant rows never cleared after read; no refresh on return after a workout rename. /tmp .bak files (not ours, leave alone).

## Parked
Gym leave alert Save during finish check (not a real bug). Detail sheet active flag (cannot prove). Row 23 simulator runs. Nested RN-screens dedupe. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). es and fr text, null quiet hours, 0 kcal rule, formatGrams, server limits, 403 source. restore and useExportShare build the same busy and stale guard.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Stale data: check queueSession() === session before any toast or navigation after a write. Double tap guard: ownerGuard. Whole-number mode reads a comma as thousands separator. A test importing React Native must be *.render.test.tsx. Tests go in src/__tests__, never src/app. Jev signals advisory only. Unsent saves kept after expired session; cleared only if a different account signs in. Refactors do not count toward Row 31. Bodyweight reps in muscle volume stay weight 1. Repeated report on one task: park and move on. kgPerLb 0.45359237 in gym/schedule.go kept on purpose. Go constants live in energy.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci only, inside perl alarm, never -u, TZ Australia/Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable, use -count=1. lume_test_local has no migrations applied. Source-grep tests break on refactors. Prove each new test by removing its fix first. Clear Linking.openURL spy before asserting. zsh: use ${=VAR} to split lists.

LATEST CLAUDE CODE REPORT (1357): no delete-workout path in templates.tsx; api.gym.deleteTemplate exists but nothing calls it. No change, no test. tsc 0. Server deletes set schedule days to rest days (safe). Asked Isa whether launch needs delete (listed in NEXT 17).

JEV: run 46% (advisory). Chose the bug hunt that counts toward exit.