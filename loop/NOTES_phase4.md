# Lume Loop Notes: Phase 4 (1367 done, 1368 running)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Every prompt names loop/phase4 and ends DONE, CHECKED, BLOCKED, NEXT. Max 8 numbered steps per prompt.

## Checkpoint
1365 clean: tsc 0; Jest 554 suites, 4,876 tests; Go -race 50 ok; lint 0.
Next checkpoint: 1380.

## Row 31 exit
Clean bug-free rounds in a row: 0 of 10 (reset by 1367 saved food offline bug).
Bugs found: 1351 (gym seedOf unit), 1358 (freeze spent before server confirm), 1359 (frozen day read as trained), 1360 (device freeze not refunded after quick log on frozen day), 1366 (freeze Done on trained day or broken streak), 1367 (saved food create and delete skipped offline queue). All fixed.
Not counted: gate, render, closing-check, refactor, wording, checkpoint, follow-up, read-only, comment, rejected prompt rounds.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL. Simulator flows only in row 23 and soak rows.

## Code notes
Owner guard: src/lib/ownerGuard.ts. Freeze: applyFreeze waits for server (mutations.ts); sheet uses ownerGuard(queueSession). Freeze Done needs streak.lastGymDate = yesterday (freeze.tsx). Freezes never queued. Freeze refund on same-day training in gymStore.ts (countToday, freezeDate). 402 paywall: onePaywallAtATime (src/lib/billing/upgradePrompt.ts). Restore: oneRestoreAtATime (src/lib/billing/restoreGuard.ts). Push guard: usePushOnce (src/lib/nav.ts).
Food writes: logMeal (queued, instant), saveFoodLog (waits for server), saveFood and unsaveFood (queued via runOrQueue and keepWrite, 1367). All correct per 1362 and 1367.
Unit constants: LB_TO_KG, INCH_TO_CM in src/lib/units.ts. Go: energy.LbToKg, energy.InchToCm.
Server refuses unknown body and gym units. Migrations 20261205000001 and 20261205000002.

## Loop queue
Now: 1368 schedule.tsx header comment fixed (Jev 84%, chosen over Idempotency for a concrete reason: needs schema approval).
Next candidates: log-session.tsx line 74 English fallback 'Exercise'; 'Nice' leaves log sheet open.
Parked for Isa decision: saved-food create Idempotency-Key (lost reply makes a duplicate dish; needs unique key on saved_foods, hosted migration). Same gap as createTemplate.
Later (refactor, not counted): five freeze duplicates; sendSavedDelete and sendDelete near copies; drop offsetDays trap in applyFreeze.
Later: quick log during in-flight freeze leaves device out of step until refresh.
Later: Go 'active' activity level vs app ActivityLevel (Isa decision 8).
Later: freeze sheet gives no reason when Done is off (needs new en string, Isa decision).

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Hosted migrations 20261205000001 and 20261205000002: run the check query in OWNER_CHECKS_phase4.md section 6 first, then apply.
5. Project Prettier config.
6. Approve removing unused settings.privacyDetails.exportSubject from en, es, fr.
7. Approve or refuse a unique Idempotency-Key on saved_foods (new migration, local first, hosted later).
8. Decide Go 'active' activity level: add to app or remove from Go.
9. Confirm paste readings: '1,234.5'=1234.5; '0,500'=0.5; '1.234,5'=1234.5; '1.234' stays 1.234; '12.345,678' refused at 6 chars.
10. Confirm freezing should fail offline (current behaviour kept).
11. Items 10 to 19: see Blocked on Isa.
12. Is a streak or freeze change from another device shown only after pull-to-refresh or relaunch acceptable?
13. Freeze sheet: is a reason line for disabled Done wanted? (needs en string)

## Blocked on Isa (do not retry)
gymSession.unitKg always says kg (needs en only key). Comma in whole-number mode. Muscle volume unit label. Bodyweight reps in volume. es and fr plannedSetsWeight space. Weight with no unit (kg or user unit). Gym leave alert status-read failure. Delete workout control. Offline freeze behaviour. es and fr gym.freeze.failed. Lb label for gym value box. Whether launch needs a way to delete a workout. Saved-food Idempotency-Key migration.

## Not fixed (spotted)
Expo export. Plan uses UTC when zone unreadable. Many files fail prettier --check. Stale comment in gymStreakStripFootnote.render.test.tsx. Recents on recipe screen only cover selected day. Lb celebration shows one decimal, kg whole kg. Shared expo-router mock in render/setup.ts has no useNavigation. Go 'active' not in app ActivityLevel. Stored mixed-unit muscle totals wrong until rebuilt. 76 suites print console output. planned_weight_unit is on template_exercises, not gym_exercises. units.ts: LB_PER_KG and LB_TO_KG not exact reciprocals. Dev builds seeded from mock data have no lastGymDate, so freeze Done is off until server streak loads. editSavedFood is local only (no backend update endpoint). If saved-food delete is refused outright, dish returns on refresh with no message. /tmp .bak files (not ours, leave alone).

## Parked
Gym leave alert Save during finish check (not a real bug). Detail sheet active flag (cannot prove). Row 23 simulator runs. Nested RN-screens dedupe. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). es and fr text, null quiet hours, 0 kcal rule, formatGrams, server limits, 403 source. restore and useExportShare build the same busy and stale guard.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Stale data: check queueSession() === session before any toast or navigation after a write. Double tap guard: ownerGuard. Whole-number mode reads a comma as thousands separator. A test importing React Native must be *.render.test.tsx. Tests go in src/__tests__, never src/app. Jev signals advisory only. Unsent saves kept after expired session; cleared only if a different account signs in. Refactors and comment fixes do not count toward Row 31. Bodyweight reps in muscle volume stay weight 1. Repeated report on one task: park and move on. kgPerLb 0.45359237 in gym/schedule.go kept on purpose. Go constants live in energy. Freeze fix kept as shipped (1358, 1359, 1360, 1366). Freezing fails offline instead of queueing. 1366: freeze test input changed (not assertion) because the server refuses no-streak freezes. 1367: saved food offline fix kept; three render tests changed only in how they catch the create. 1368: Jev chose schedule comment over Idempotency (needs schema approval from Isa). Checkpoint at 1380.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci only, inside perl alarm, never -u, TZ Australia/Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable, use -count=1. lume_test_local has no migrations applied. Source-grep tests break on refactors. Prove each new test by removing its fix first. Clear Linking.openURL spy before asserting. zsh: use ${=VAR} to split lists. frozenDayTrained.test.ts sits in src/__tests__/. A test importing React Native must be *.render.test.tsx.