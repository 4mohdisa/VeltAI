# Lume Loop Notes: Phase 4 (round 1277, RUNNING)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es and fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts: max 8 numbered steps, up to 3 same-kind screens. Prompts end DONE, CHECKED, BLOCKED, NEXT.

## Checkpoint
1275: tsc 0, Jest 537 suites (4,751 tests), Go -race 49 packages ok. Next checkpoint at 1290.

## Row 31 exit
Clean rounds since last bug: 1 of 10 (1276). Last bug 1273. Clean: 1234, 1238, 1240, 1276. Bugs: 1235, 1236, 1237, 1246, 1248, 1263, 1264, 1268, 1273. Gate, pin, render, closing-check, sweep, no-change, refactor and checkpoint rounds do not count. Bug hunt rounds with no bug do count as clean.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL.

## Push guard
usePushOnce in src/lib/nav.ts (pushOnce, rearm). Used in tab bar, Food, Gym, plan, meals, Profile settings rows. Update source-grep tests after each change.

## Export
useExportShare() in src/lib/exportShare.ts, used by profile/index.tsx and profile/privacy.tsx. Signed-out tap shows onboarding.sessionExpired and sends no request. Share subject settings.exportTitle.

## Fixed
1187 1189 1193 1197 1207 1208 1209 1217 1222 1223 1225 1227 1229 1231 1233 1235 1236 1237 1238 1241 1243 1244 1246 1247 1248 1262 1263 1264 1265 1266 1268 1269 1273 1274.
Closed: 1211 1214 1215 (not a bug) 1218 1220 1226 1228 1232 1234 1240 1242 1271 (SaveFood: no such component; one-tap adds are intended). 1276: food search and recents read, no bug.

## Loop queue
1277: gate, type check after read only round 1276.
1278: property tests on calorie and goal logic (floor 1500, female 1200), then bug hunts until the exit rule is met.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat, hosted steps: OWNER_CHECKS_phase4.md.
4. Project Prettier config.
5. Product questions: see Blocked list.
6. Approve removing unused settings.privacyDetails.exportSubject from en, es and fr (needs es and fr edit).
7. Name the screen and button for the save-before-confirm food bug, if you still see it.
8. Decide whether the root-opened /gym/session same-frame Finish case needs its own guard.

## Blocked on Isa (do not retry)
Product, shared helper, platform, copy, feedback switch and tooling items as listed in OWNER_CHECKS_phase4.md. Copy (es and fr off limits): consent, win back, leaving, paywall terms, legal, FAQ, gym duration.

## Not fixed (spotted)
Lint import rules. expo export. Plan uses UTC when zone unreadable. Half-down rounding (1.15 kg shows 1.1). Number bar whole mode turns 12.5 into 125. Many files fail prettier --check. Closing scanner during barcode lookup can open detail sheet. Saved food and streak freezes bypass queue. Stale comment in gymStreakStripFootnote.render.test.tsx. settings.privacyDetails.exportSubject unused in en, es and fr. Save-before-confirm food bug: no repro yet. Restore toast has no account check (profile/index.tsx). Export duplicated in profile/index.tsx and profile/privacy.tsx. Export tapped while signed out in profile/privacy.tsx may send a request. Gym Finish on a root-opened /gym/session that cannot go back: a same-frame second tap can still open the already-logged sheet (existing design, rare). Recents on the recipe screen only cover the selected Food tab day (product choice).

## Parked
Row 23 simulator runs. Nested RN-screens dedupe. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Router.push not cleared in measurements.render.test.tsx. Open from earlier handovers: es and fr text, null quiet hours, 0 kcal rule, formatGrams, server limits, 403 source.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Goals refuses below floor, never raises. Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Refused input saves nothing. Stale data: check queueSession() === session before any toast or navigation after a write. Double tap guard: ref checked at handler start, never cleared. Export subject: settings.exportTitle. Export account check uses queueAccount(). Jev ask rejected again (no-ask rule).

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci only, inside perl alarm, never -u. Timezone Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable. Pass changed test files to Jest separately. Source-grep tests break on refactors. Spy on expo-router with jest.requireMock. React Compiler wraps onPress. Never pgrep -fl on node wrappers.