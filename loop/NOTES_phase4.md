# Lume Loop Notes: Phase 4 (round 1267, RUNNING)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es and fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts: max 8 numbered steps, up to 3 screens of one kind. Prompts end DONE, CHECKED, BLOCKED, NEXT. Every prompt names the loop/phase4 branch and forbids git state changes.

## Checkpoint
1258 clean: tsc 0, Jest 536/536 suites, 4,740 tests, 10 snapshots; Go -race 49 ok. 1266 restore fix since then. 1267 checkpoint: prompt rewritten after loop rejection (branch rule added), running now. Next checkpoint: 1272 (adds Go -race).

## Row 31 exit
Clean rounds since last bug: 0 of 10. Last bug 1264. Clean: 1234, 1238, 1240. Bugs: 1235, 1236, 1237, 1246, 1248, 1263, 1264. Gate, pin, render, closing-check, sweep, no-change, refactor and checkpoint rounds do not count.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL.

## Push guard
usePushOnce in src/lib/nav.ts (pushOnce, rearm). Used in tab bar, Food, Gym, plan, meals and Profile settings rows (incl. Thinking of leaving, 1265). Update source-grep tests after each change.

## Fixed
1187 1189 1193 1197 1207 1208 1209 1217 1222 1223 1225 1227 1229 1231 1233 1235 1236 1237 1238 1241 1243 1244 1246 1247 1248 1262 1263 1264 1265 1266.
Closed: 1211 1214 1215 (not a bug) 1218 1220 1226 1228 1232 1234 1240 1242.

## Loop queue
1267: checkpoint (full Jest, tsc, no file changes). 1268: export dedupe into one shared helper (profile/index.tsx and profile/privacy.tsx). Then: signed-out export 401 (session check before request). 1272: checkpoint with Go -race. Row 31 soak continues until exit rule met.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat, hosted steps: OWNER_CHECKS_phase4.md.
4. Project Prettier config.
5. Product questions: see Blocked list.

## Blocked on Isa (do not retry)
Product, shared helper, platform, copy, feedback switch and tooling items as listed in OWNER_CHECKS_phase4.md. Copy (es and fr off limits): consent, win back, leaving, paywall terms, legal, FAQ, gym duration.

## Not fixed (spotted)
Export duplicated in profile/index.tsx and profile/privacy.tsx (two share subjects). Signed-out export sends no token (401, harmless). SaveFood saves before server confirms. Lint import rules. expo export. Plan uses UTC when zone unreadable. Half-down rounding (1.15 kg shows 1.1). Number bar whole mode turns 12.5 into 125. Many files fail prettier --check. One-tap add shows Added before server confirms. Closing scanner during barcode lookup can open detail sheet. Saved food and streak freezes bypass queue. Stale comment in gymStreakStripFootnote.render.test.tsx. Row 31 note lacks a line for 1263 (restore toast account check; verify in 1268).

## Parked
Row 23 simulator runs. Nested RN-screens dedupe. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Router.push not cleared in measurements.render.test.tsx. After sign out, read hooks send one request with no token (401, harmless).

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Goals refuses below floor, never raises. Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Refused input saves nothing. Stale data: check queueSession() === session before any toast or navigation after a write. Double tap guard: ref checked at handler start. 1263: restore toast account check = bug fix. 1264 and 1266: restore guard keyed by session. 1267 checkpoint kept over 1268 export dedupe: restore edit in 1266 needs a full run first.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci only, inside perl alarm, never -u. Timezone Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable. Pass changed test files to Jest separately. Source-grep tests break on refactors. Spy on expo-router with jest.requireMock. React Compiler wraps onPress. Never pgrep -fl on node wrappers.