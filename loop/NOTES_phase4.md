# Lume Loop Notes: Phase 4 (round 597)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge.

## Isa checks (not blocking)
OWNER_CHECKS_phase4.md holds the list. Key: migrations 20261130000001 and 20261201000001; Go patch pin; LUME_DB_MAX_CONNS; StoreKit scheme; scan model approval; USDA key; Maestro install; App Store prices; notification storage and consent withdrawal; 2 hour soak; light only; hosting and Clerk LUME_ renames; lume:// scheme; web legal.ts and faq.ts still promise a free tier; CLAUDE.md asks for es and fr (update to English only).

## State
BUILT: 1-5, 2.2, 2b-2d, 6, 7, 8, 10-19, 14a, 14b, 21, 22, 24, 25, 26, 27, 28, 30 (26 and 27 owner check pending).
PARTIAL: 6b, 9, 20, 31.
DIFFERENT: 23.
Round 591: full checkpoint green. Round 595: save leaving session open unticks rows (4 tests). Round 596: checkpoint, no changes.

## Next
Round 597: match 'Today' by date, not English label (index.tsx:62, gymStore.ts). Then: Summary hides gym card when only food fails.
Loop rules: max 5 numbered steps per prompt (loop rejected 6), up to 3 screens or components of one kind. One follow-up round per partly-done flag. No two closing-check rounds in a row for the same task.

## Open work
- 14a: HealthKit not wired. Open: feature_rated analytics, don't-ask-again, Ask me switch, npm run feedback.
- 20: both scan clients hardcode gemini-2.5-flash (404 live).
- 22: coverage report, state matrix, parity extension, accessibility parked.
- 25: concurrent edits untested; conflict PATCH loses edit; synced edits not queued; in-flight POST lands after delete.
- 31: Today match by label (round 597); Summary hides gym card when only food fails; Summary shares one error for food and gym; gym/session.tsx:655 replace may stack tabs; direct open does not re-read today after save; open screens do not redraw at midnight; server already_checked_in not tied to a date; streak restart after a missed day waits for refresh; queued workout row not rebuilt after restart; refused queued workout keeps flag until refresh; /gym/session opened directly saves without checking today.
- Pull to refresh briefly disables gym button. Worker force exit warning: intermittent, untraced.
- Translations: same day sheet strings and 'Today' matching are English only.

## Parked (fix only in its row)
- 21: search 200 with no results when both sources fail; 429 generic error; OFF values not range checked.
- 20: wire LUME_GEMINI_SCAN_MODEL; null or {} Gemini output accepted; Claude legacy model; AI_COSTS.md limit 40 vs code 20.
- 8: win back copy; cancelled plan opens winback; refunded plans show paywall.
- 7: trial copy; Restore during purchase; Subscribe during restore.
- 9: usage sentence; Apple signature unchecked (flag off).
- 19: gym sessions query misleads planner; profile insert repeated on food create.
- 26: seed guard accepts any localhost port; lume_test_local lacks schema_migrations; seed users cannot sign in.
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
- Code: hardcoded strings (ProfileAvatarButton, 'Profile and settings'); 243 console lines; two useApi; two near-copy export functions.
- Docs: LUMO_ names in FIRST_RUN_CHECKLIST and DEPLOYMENT_SECURITY; DEPLOY.md never creates /etc/lume; CONFIG.md says Lumo; Dockerfile golang:1.26-bookworm unpinned.
- 22: '+' logs unknown calories as 0; AFCD missing macros become 0.
- 25 (carried): queued foods survive refresh; deleting queued confirmed scan leaves review card; direct scan saves after row removed; label scan local row lacks fibre, ml as grams; final 401 new log not queued; queue.ts English only.

## Blocked on Isa (do not retry)
Migration approvals; integration paging; null context; null byte guard; shared test helper; shared rate limiter; coverage scope; 403 vs 404 (403 kept); RevenueCat header; pool size. Copy: consent, win back, leaving, target weight, paywall terms, retention message, web legal and FAQ wording, Summary gym error wording. Apple and RevenueCat: Retention access, sandbox, product IDs, prices. Push and HealthKit: device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account, Maestro (sign in needs emailed code). Confirm: scan body limit 24 MB; scan model approval; app light only. Dependencies: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4. Throttle ruling: chip and Settings share one limit. Live Gemini scan model 404 (launch risk). GET /api/food/logs must return idempotency key; /api/scan/confirm ignores queue key. Row 26: notification storage; AI consent withdrawn vs never answered. Two workouts a day: rule needed (backend accepts). Loop prompt limit: brief says 8 steps, loop enforces 5.

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json, storekit/. Existing migrations never edited.

## Decisions (never delete)
- Local Postgres and sandbox keys only. Deploys are Isa's.
- English only at launch. es and fr untouched. Parity: es and fr must have no keys missing from en. New strings en only.
- Onboarding: target optional; Continue never disabled; calorie floor 1500 (1200 female).
- 402 opens /onboarding/paywall. Deletion: Clerk first, then rows; Clerk 404 counts as deleted.
- AI consent gated on server; Anthropic only when LLM_PROVIDER=claude.
- Only src/lib/billing/purchases.ts imports RevenueCat. Trial only when store says eligible. No price text in Apple messages.
- Retention flag off. No food, body or workout values in analytics. Analytics and notifications off by default.
- Health: null when not granted. Snapshots by hand, never -u. Rows 16-17: rollback is forward fix only.
- Rate limits only through an existing limiter; none means park.
- Scan body limit 24 MB on scan routes, image 15 MB decoded.
- Unknown food figures show an en dash, never 0.
- Chip prompt recorded when shown. Live AI calls only in row 20, gated by LUME_TEST_LIVE_AI=1, max 30 a day.
- Isa forbids asking; open items are parked.
- Row 27: growth over 100 MB measured from minute 10. 2 hour run is an owner check.
- Soak exit read as row 31 (10 clean rounds).
- Round 574: row 28 closed by time box. Round 577: row 30 closed by time box.
- Round 586: second workout row id fixed. Round 588: gymLoggedToday reads through currentStreak.
- Round 589: same-day Finish confirm checks today on open and after each save.
- Round 590: hydrateGym keeps queued workouts and the logged-today flag.
- Round 592: workout_logged tracked once, in logGymSession only.
- Round 594: empty gym session refused before save, en only message.
- Round 595: save leaving the session open unticks every row (explicit unticks, typed sets kept).
- Round 595: CLAUDE.md conflict parked as owner check (it still asks for en, es, fr).
- Round 597: Today matched by date, not label. Visible label unchanged.
- Round 597: prompt kept to 5 steps because the loop rejected 6; brief allows 8. Conflict logged for Isa.

## Gotchas
Jest: full paths, --ci, output redirected, never -u. en.json and detail.tsx fail Prettier at HEAD: never --write. Go TestPG: LUME_TEST_DATABASE_URL on command line only. Use Node 22 (nvm use 22). govulncheck: run from backend/ only. npm ci removes the local expo-modules-jsi patch: reapply before a simulator build. Tests rendering skeletons must mock LoadingSkeleton. No typecheck script: use npx tsc --noEmit. Go fake clock: testing/synctest. backend/.env names missing role lume; Colima on 55432; port 8080 server is stale. No Prettier in the repo. Every prompt must say: work only on loop/phase4, never switch, push or merge.