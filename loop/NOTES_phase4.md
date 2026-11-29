# Lume Loop Notes: Phase 4
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge.

## Isa checks (not blocking)
See OWNER_CHECKS_phase4.md. Key: apply migrations 20261130000001 and 20261201000001; pin Go patch; LUME_DB_MAX_CONNS; storekit scheme; approve scan model; USDA key; install Maestro; real prices in App Store Connect; notification storage and consent withdrawal rulings; 2 hour soak; app light only; hosting and production Clerk LUME_ renames; allow lume:// scheme; web legal and FAQ wording (web/lib/legal.ts and web/lib/faq.ts still promise a free tier).

## State (round 582)
BUILT: 1-5, 2.2, 2b-2d, 6, 7, 8, 10-19, 14a, 14b, 21, 22, 24, 25, 26 (owner check pending), 27 (owner check pending), 28 (time box closed), 30 (time box closed). PARTIAL: 6b, 9, 20, 31. DIFFERENT: 23.

## Next
Round 582: checkpoint (tsc and full Jest, no changes). Then gym/session.tsx same day check (read only first).
Max 8 numbered steps per prompt. Up to 3 screens or components of the same kind.
One follow-up round per flagged task. No two closing-check rounds in a row for the same task.

## Row 23 (DIFFERENT, time box closed)
Done: .maestro/row23_tabs.yaml; testIDs tab-index, tab-food, tab-gym.
Blocked: Maestro not installed; sign in needs E2E account; seed users have no Clerk account; backend/.env names missing role lume.

## Row 27 (BUILT, owner check pending)
Done: scripts/soak-watch.mjs with --self-test; .maestro/row27_soak.yaml never run.
Possible leak: router.replace('/(tabs)/gym') at gym/session.tsx:655 and log-session.tsx:112.

## Row 28 (BUILT, time box)
Done: Summary render snapshots (6 cases, en). Summary error: gym prompt hidden on failed read, Try again shown.
Parked: Food tab snapshot, compact format, compare script, larger text, empty week zeros, shared safe area helper.

## Row 30 (BUILT, time box)
Done: CONFIG.md corrected; DEPLOY, TESTFLIGHT, ENV_SHEET and FIRST_RUN docs aligned to lume names and no free tier.
Parked: LUMO_ names in FIRST_RUN_CHECKLIST.md and DEPLOYMENT_SECURITY.md; DEPLOY.md startup message and /etc/lume step; TESTFLIGHT step 10; CONFIG.md title says Lumo; ProfileAvatarButton hardcoded English; quick-add has no app caller.

## Row 31 (PARTIAL)
Done round 580: Gym tab button disabled while loading or failed.
Done round 581: log sheet (src/app/gym/log-session.tsx) shows skeleton or notice on loading or failed read; both save buttons disabled when logged today. Covered by gymLogSheetGuard.render.test.tsx.
Open: gymLoggedToday not recalculated at midnight; /gym/session.tsx saves without checking today; Summary hides gym card when only food fails; Summary shares one error for food and gym reads.

## Open work (condensed)
- 11: device steps parked.
- 14a: HealthKit not wired. Open: feature_rated analytics, don't-ask-again, Ask me switch, npm run feedback.
- 20: both scan clients hardcode gemini-2.5-flash (404 live).
- 22: coverage report, state matrix, parity extension, accessibility checks parked.
- 25: concurrent edits untested; conflict PATCH loses edit; synced edits not queued; in-flight POST lands after delete; used through midnight, quick add, label scan, saved meals, recipes log old day.
- 26: notification settings device only.
- Pull to refresh briefly disables the gym button (counts as loading). Try again sits far from the disabled button.
- Worker force exit warning seen once in round 574; intermittent, untraced.

## Parked (fix only in its row)
- 21: search 200 with no results when both sources fail; 429 generic error; OFF values not range checked.
- 20: wire LUME_GEMINI_SCAN_MODEL; null or {} Gemini output accepted; Claude legacy model; AI_COSTS.md limit 40 vs code 20.
- 8: win back copy; cancelled plan opens winback; refunded plans show paywall.
- 7: trial copy; Restore during purchase; Subscribe during restore.
- 9: usage sentence; Apple signature unchecked (flag off).
- 19: gym sessions query misleads planner; profile insert repeated on food create.
- 26: seed guard accepts any localhost port; lume_test_local lacks schema_migrations.
- Food: scan log delete FK; saved food skips checks; food name uncapped; ai.go:401 untested.
- Gym: exercise POST 200 not 201; session PATCH accepts future date and negative duration.
- Goals and recipes: weight_goal, activity_level, source unchecked; recipes random order.
- Integrations: sync caps 50/25; expired token 502. Legal: web lacks push, Sentry, PostHog.
- Push: DELETE after 401; stale tokens. Schedules: meal median across midnight; quiet hours.
- RevenueCat ignores PAUSED, EXTENDED, NON_RENEWING, TEMPORARY.
- Backend: 49 id::text queries; schedule sorts before LIMIT 30; swallowed errors; no long text cap.
- Scan: HEIC and WebP skip bitmap check; corrupt files reach Gemini.
- Security: rate limits untested; redirect test records unfixed behaviour; Apple webhook no signature check.
- Npm: 39 findings left. Migrations: schema test skips columns; no CONCURRENTLY guard.
- Code: hardcoded strings; 243 console lines; two useApi; two near-copy export functions.
- Tests: 4 refetch and lifecycle gaps. Docs: Dockerfile golang:1.26-bookworm unpinned.
- 22: '+' logs unknown calories as 0; AFCD missing macros become 0.
- 25 (carried): queued foods survive refresh; deleting a queued confirmed scan leaves review card; direct scan saves after row removed; past day pipeline scan sends today; label scan local row lacks fibre, ml as grams; final 401 new log not queued; queue.ts English only.
- Two workouts in a day: backend accepts (decided round 582, keep).

## Blocked on Isa (do not retry)
Migration approvals; integration paging; null context; null byte guard; shared test helper; shared rate limiter; coverage scope; 403 vs 404 (403 kept); RevenueCat header; pool size. Copy: consent, win back, leaving, target weight, paywall terms, retention message, web legal and FAQ wording. Summary gym error wording. Apple and RevenueCat: Retention access, sandbox, product IDs, prices. Push and HealthKit: device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account, Maestro. Confirm: scan body limit 24 MB; scan model approval; app light only. Dependencies: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4. Throttle ruling: chip and Settings share one limit. Live Gemini scan model 404 (launch risk). GET /api/food/logs must return idempotency key; /api/scan/confirm ignores queue key. Row 26: notification storage; AI consent withdrawn vs never answered. Two workouts a day: rule needed (backend accepts, app sheet blocks second log).

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json, storekit/. Existing migrations never edited.

## Decisions (never delete)
- Local Postgres and sandbox keys only. Deploys are Isa's.
- English only at launch. es and fr untouched. Parity: es and fr must have no keys missing from en. New strings en only.
- Onboarding: target optional; Continue never disabled; calorie floor 1500 (1200 female).
- 402 opens /onboarding/paywall. Deletion: Clerk first, then rows; Clerk 404 counts as deleted.
- AI consent gated on server; Anthropic only when LLM_PROVIDER=claude.
- Only src/lib/billing/purchases.ts imports RevenueCat. Trial only when store says eligible. No price text in Apple messages. Prices set in App Store Connect, not in repo.
- Retention flag off. No food, body or workout values in analytics. Analytics and notifications off by default.
- Health: null when not granted. Snapshots by hand, never -u. Rows 16-17: rollback is forward fix only.
- Rate limits only through an existing limiter; none means park.
- Scan body limit 24 MB on scan routes, image 15 MB decoded.
- Unknown food figures show an en dash, never 0.
- Chip prompt recorded when shown.
- Live AI calls only in row 20, gated by LUME_TEST_LIVE_AI=1, max 30 a day.
- Isa forbids asking; open items are parked.
- Row 27: growth over 100 MB measured from minute 10. 2 hour run is an owner check.
- Soak exit read as row 31 (10 clean rounds).
- Round 574: row 28 time box closed. Round 577: row 30 closed by time box.
- Round 579: row 30 leftovers parked, stays BUILT (override 6).
- Round 580: gym tab button guarded. Round 581: log sheet guard done.
- Round 582: checkpoint run (tsc and full Jest). Two-workouts rule parked for Isa; backend unchanged.

## Gotchas
Jest: full paths, --ci, output redirected, never -u. en.json and detail.tsx fail Prettier at HEAD: never --write. Go TestPG: LUME_TEST_DATABASE_URL on command line only. Use Node 22 (nvm use 22). govulncheck: run from backend/ only. npm ci removes the local expo-modules-jsi patch: reapply before a simulator build. Tests rendering skeletons must mock LoadingSkeleton. No typecheck script: use npx tsc --noEmit. Go fake clock: testing/synctest. backend/.env names missing role lume; Colima on 55432; port 8080 server is stale. No Prettier in the repo. Every prompt must say: work only on loop/phase4, never switch, push or merge.