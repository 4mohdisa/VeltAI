# Lume Loop Notes: Phase 4 (1364 done, 1365 checkpoint next)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Every prompt names loop/phase4 and ends DONE, CHECKED, BLOCKED, NEXT.

## Checkpoint
1350 clean: tsc 0; Jest 550 suites, 4,866 tests; Go -race 50 ok; lint 0.
Next checkpoint: 1365 (running now). Then 1380.

## Row 31 exit
Clean bug-free rounds in a row: 1 of 10 (1362 clean; 1364 review found no bug, counts as clean only if 1365 is clean). Reset by 1360.
Bugs found: 1351 (gym seedOf unit), 1358 (freeze spent before server confirm), 1359 (frozen day read as trained), 1360 (device freeze not refunded after quick log on frozen day). All fixed.
Not counted: gate, render, closing-check, refactor, wording, checkpoint, follow-up, read-only, review, rejected prompt rounds.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL. Simulator flows only in row 23 and soak rows.

## Code notes
Owner guard: src/lib/ownerGuard.ts. Freeze: applyFreeze waits for server (mutations.ts); sheet uses ownerGuard(queueSession). Freezes never queued. Freeze refund on same-day training in gymStore.ts (countToday, freezeDate). 402 paywall: onePaywallAtATime (src/lib/billing/upgradePrompt.ts). Restore: oneRestoreAtATime (src/lib/billing/restoreGuard.ts). Push guard: usePushOnce (src/lib/nav.ts).
Food writes: logMeal (queued, instant) and saveFoodLog (waits for server). Both correct per 1362.
Unit constants: LB_TO_KG, INCH_TO_CM in src/lib/units.ts. Go: energy.LbToKg, energy.InchToCm.
Server refuses unknown body and gym units. Migrations 20261205000001 and 20261205000002.

## Loop queue
Now: 1365 checkpoint (tsc, full Jest, Go -race ./..., lint). Record in loop/CHECKPOINT_phase4.md.
Then: 1366 freeze sheet Done disabled on a day already trained or a broken streak (freeze.tsx, one condition). Prove the test by removing the fix first. Jev ranked it 96%.
Then: saved-food create and delete skip the offline queue (needs queued path and id swap; own round).
Later (refactor, not counted): five freeze duplicates (frozenToday helper; 'one freeze' constant; freezeDate vs frozenDates; shared test setup; drop offsetDays trap and the marked.uncounted! assertion).
Later: quick log during in-flight freeze leaves device out of step until refresh.
Later: Go 'active' activity level vs app ActivityLevel (Isa decision 8).
Later: schedule.tsx header comment (lines 3-4) contradicts rollback.
Later: log-session.tsx line 74 stores English fallback 'Exercise'.
Later: 'Nice' leaves log sheet open when nothing is behind it.
Later: createTemplate retry can duplicate a workout (no idempotency key). Server change, own round.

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
10. Confirm freezing should fail offline (current behaviour kept).
11. Items 10 to 19: see Blocked on Isa.
12. Is a streak or freeze change from another device shown only after pull-to-refresh or relaunch acceptable?

## Blocked on Isa (do not retry)
gymSession.unitKg always says kg (needs en only key). Comma in whole-number mode. Muscle volume unit label. Bodyweight reps in volume. es and fr plannedSetsWeight space. Weight with no unit (kg or user unit). Gym leave alert status-read failure. Delete workout control. Offline freeze behaviour. es and fr gym.freeze.failed. Lb label for gym value box. Whether launch needs a way to delete a workout. Repeated 1364 BLOCKED list: same items, not retried.

## Not fixed (spotted)
Freeze sheet offers Done on a day already trained; server refuses as permanent, user sees 'Try again' (queued as 1366). units.ts: LB_PER_KG and LB_TO_KG not exact reciprocals. Expo export. Plan uses UTC when zone unreadable. Many files fail prettier --check. Saved food create and delete bypass the queue. Stale comment in gymStreakStripFootnote.render.test.tsx. Recents on recipe screen only cover selected day. Lb celebration shows one decimal, kg whole kg. Shared expo-router mock in render/setup.ts has no useNavigation. Go 'active' not in app ActivityLevel. Stored mixed-unit muscle totals wrong until rebuilt. 76 suites print console output. log-session.tsx line 74 English fallback 'Exercise'. 'Nice' leaves sheet open when no screen behind it. planned_weight_unit is on template_exercises, not gym_exercises. freeze.render.test.tsx mocks api without freeze (fine while it never taps Done). /tmp .bak files (not ours, leave alone).

## Parked
Gym leave alert Save during finish check (not a real bug). Detail sheet active flag (cannot prove). Row 23 simulator runs. Nested RN-screens dedupe. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). es and fr text, null quiet hours, 0 kcal rule, formatGrams, server limits, 403 source. restore and useExportShare build the same busy and stale guard.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Stale data: check queueSession() === session before any toast or navigation after a write. Double tap guard: ownerGuard. Whole-number mode reads a comma as thousands separator. A test importing React Native must be *.render.test.tsx. Tests go in src/__tests__, never src/app. Jev signals advisory only. Unsent saves kept after expired session; cleared only if a different account signs in. Refactors do not count toward Row 31. Bodyweight reps in muscle volume stay weight 1. Repeated report on one task: park and move on. kgPerLb 0.45359237 in gym/schedule.go kept on purpose. Go constants live in energy. Freeze fix kept as shipped (1358, 1359, 1360) until Isa confirms offline behaviour. 1361: Jev said stop 53%; run kept. 1362: loop flag reviewed, tsc ran, no files changed. 1363: Jev said stop 53%; run kept. 1364: review run kept (Jev 45%). 1365: scheduled checkpoint kept over Jev's freeze Done pick (96%). Reason: four rounds of freeze changes since the 1349 full run; the checkpoint must verify the base before the 1366 fix.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci only, inside perl alarm, never -u, TZ Australia/Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable, use -count=1. lume_test_local has no migrations applied. Source-grep tests break on refactors. Prove each new test by removing its fix first. Clear Linking.openURL spy before asserting. zsh: use ${=VAR} to split lists. frozenDayTrained.test.ts sits in src/__tests__/.