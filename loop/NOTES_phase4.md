# Lume Loop Notes: Phase 4 (round 1298, RUNNING)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es and fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts: MAX 8 numbered steps. Every prompt ends DONE, CHECKED, BLOCKED, NEXT.

## Checkpoint
Full verify checkpoint 1297: tsc 0 errors, lint --max-warnings 0 clean, Jest 545 suites (4,809 tests, 10 snapshots), Go -race 50 packages ok, migrations 10 ok, secrets scan clean, manifest OK.

## Row 31 exit
Clean rounds since last bug: 0 of 10 (counter restarted after bug 1296).
Bugs: 1235, 1236, 1237, 1246, 1248, 1263, 1264, 1268, 1273, 1281, 1284, 1286, 1287, 1288, 1289, 1291, 1292, 1293, 1294, 1295, 1296.
Not counted: gate, pin, render, closing-check, sweep, no-change, refactor, wording, checkpoint rounds; 1277, 1279, 1282, 1290, 1297.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL. Rows say built, never verified (Isa verifies).

## Code notes
Push guard: usePushOnce in src/lib/nav.ts, used in tab bar, Food, Gym, plan, meals, Profile settings rows. Update source-grep tests after each change.
Export: useExportShare() in src/lib/exportShare.ts, used by profile/index.tsx and profile/privacy.tsx. Signed out sends no request. Share subject settings.exportTitle.
Gym session: seedOf(row) in src/app/gym/session.tsx merges last session over plan. LastSets carries weight_unit (gymRange.ts).
Celebration: log-session.tsx reads useUnitPreferences().weight (1284). kg path Math.round, lb path converts exact kg once (1293). Dash when no minutes derive (1289).
Number bar: sanitise rounds a decimal in whole-number mode with Math.round (1286). Done pill uses common.done (1287).
Muscle chart volume: formatVolume rounds to whole hundreds, switches to thousands at 999.5 and up (1288, 1292). Round 1298 makes it follow the weight unit.
Negative zero: formatNumber, formatWeight, formatVolume, formatHeight (cm), formatMass, formatEnergy all use `|| 0` (1294 to 1297). spokenEnergy goes through formatNumber.
Parity: Go DeriveGoals and app deriveTargets agree on six cases (1285).

## Fixed
1187 1189 1193 1197 1207 1208 1209 1217 1222 1223 1225 1227 1229 1231 1233 1235 1236 1237 1238 1241 1243 1244 1246 1247 1248 1262 1263 1264 1265 1266 1268 1269 1273 1274 1281 1284 1286 1287 1288 1289 1291 1292 1293 1294 1295 1296.
Closed (not bugs or intended): 1211 1214 1215 1218 1220 1226 1228 1232 1234 1240 1242 1271 1276 1277 1278 1280 1285.

## Loop queue
Now: round 1298. Muscle chart volume follows the user's weight unit (lb or kg).
Later: pasted '1,234' in decimal mode (product call, Isa).
Later: dedupe the busy and stale-answer guard shared by restore (profile/index.tsx) and useExportShare (refactor).
Later: Go 'active' activity level vs app ActivityLevel type (product decision, Isa).
Later: same-frame second Finish on root-opened /gym/session (rare; Isa decision 7).

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Project Prettier config.
5. Approve removing unused settings.privacyDetails.exportSubject from en, es and fr.
6. Name the screen and button for the save-before-confirm food bug, if still seen.
7. Decide whether the root-opened /gym/session same-frame Finish case needs its own guard.
8. Decide Go 'active' (1.725) activity level: add to app or remove from Go.
9. Decide the comma in whole-number mode: decimal or thousands separator (NumberEntryBar).
10. Decide the lb label for the gym value box (gymSession.unitKg always says kg).

## Blocked on Isa (do not retry)
Product, shared helper, platform, copy, feedback switch and tooling items: OWNER_CHECKS_phase4.md. Copy (es and fr off limits): consent, win back, leaving, paywall terms, legal, FAQ, gym duration.
Gym value box always says kg after a weight (gymSession.unitKg), even for lb rows. Needs an en only key. Do not retry.
Comma in whole-number mode gives 125 for '12,5'. Product call. Do not retry.

## Not fixed (spotted)
Lint import rules. expo export. Plan uses UTC when zone unreadable. Many files fail prettier --check. Closing scanner during barcode lookup can open detail sheet. Saved food and streak freezes bypass queue. Stale comment in gymStreakStripFootnote.render.test.tsx. settings.privacyDetails.exportSubject unused. Save-before-confirm food bug: no repro. Same-frame second Finish on root-opened /gym/session can open already-logged sheet (rare). Recents on recipe screen only cover selected day (product choice). Go 'active' (1.725) not in app ActivityLevel. Lb celebration shows one decimal, kg whole kg. Shared expo-router mock in render/setup.ts has no useNavigation. Decimal mode: pasted '1,234' read as 1.234. Restore and useExportShare each build their own busy and stale guard.

## Parked
Row 23 simulator runs. Nested RN-screens dedupe. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Router.push not cleared in measurements.render.test.tsx. es and fr text, null quiet hours, 0 kcal rule, formatGrams, server limits, 403 source. About 60 old /tmp/*.bak files from earlier rounds (not ours, leave alone).

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Screens refuse a goal below the floor (clampCalories(x) !== x); store clampCalories only raises or lowers as a backstop. Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Refused input saves nothing. Stale data: check queueSession() === session before any toast or navigation after a write. Double tap guard: ref checked at handler start, never cleared. Export subject: settings.exportTitle. Save-before-confirm food bug not found (no SaveFood component). Tests that open Profile use the shared expo-router mock in render/setup.ts. Jev ask rejected (no-ask rule). Jev signals advisory only. Whole-number point fix 1286 kept; comma left as is. 1288 and 1292: volume rounding in MuscleChart formatVolume. 1289: celebration dash when no minutes derive. Whole-number mode reads a comma as a thousands separator. A test importing React Native must be *.render.test.tsx. Round 1297: -0 sweep plus verify checkpoint.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci only, inside perl alarm, never -u. Timezone Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable. Pass changed test files to Jest separately. Source-grep tests break on refactors. Spy on expo-router with jest.requireMock. React Compiler wraps onPress. Never pgrep -fl on node wrappers. Prove each new test by removing its fix first.