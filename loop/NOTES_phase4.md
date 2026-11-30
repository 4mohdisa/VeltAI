# Lume Loop Notes: Phase 4 (round 687)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. No questions: park owner steps in OWNER_CHECKS_phase4.md. Prompts: max 5 numbered steps. One follow-up per flagged task. Every prompt says: work only on loop/phase4, no branch or git changes.

## State
BUILT: 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9 (copy), 23 (Maestro, sign in), 31 (soak). Row 28 BUILT by time box.
Round 686: discard signal accepted by server; discards excluded from confidence band mean and mis-sized lists. Go checkpoint not yet run since then. Simulator not run since row 23.

## Blocked on Isa (do not retry)
- URGENT: scan model shuts down 1 Dec 2026. Model approved (gemini-3.5-flash-lite, env var set locally). Needs one live scan by Isa.
- Rotate LUME_TEST_GEMINI_API_KEY: printed in full in a session output (round 686). Clear the transcript.
- Apply 20261201000002 to hosted Supabase (until then scan food delete returns 500).
- Scan removed, then sign out before its answer. Fix needs a design call on the queue and the poller.
- 403 vs 404 for another user's live food.
- Copy: consent, win back, leaving, target weight, paywall terms, retention message, web legal and FAQ, Terms free tier, Summary gym error.
- Apple and RevenueCat: Retention access, sandbox, product IDs, prices. Push and HealthKit device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account, Maestro.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT.
- Pins: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4.
- Design calls in OWNER_CHECKS_phase4.md (queue keys, idempotency, pool size, migrations, privacy wording).
- Deploy backend before app.

## Decisions from Isa
- Scan model APPROVED (gemini-3.5-flash-lite for photo, pipeline and label scans).
- Unsent saves after expired session: keep and send after sign in; clear only for a different account.
- Row 28 stays BUILT.

## Open work (row 31, in order)
1. Full Go suite checkpoint after discard change (round 687).
2. Midnight redraw of the food day.
3. Property based tests on queue logic.
4. Full Jest and Go checkpoint.
Later: add counted twice until replay; add during week load can go missing; pipeline timeout where server took the scan; late direct scan failure after sign out shows paywall to next account; refresh no replay; yesterday's refused workout in streak; gym/session.tsx:655 replace stacks tabs; already_checked_in not tied to date; effort not in queue; queued create replayed after another device edit; scan confirm no version check; server 4xx on confirm drops unsent changes; scan rename sheet not version pinned; meal reminders ignore queued changes; 25: gym and recipes no version check, label scan drops fibre and treats ml as g, in-flight POST after delete; 21: Retry-After unread, 429 only in release, search with both sources down looks like no results, AU table missing macros as 0, OFF values not range checked; other: act warnings, pull to refresh disables gym button, secrets scanner misses keys, queue.ts console.warn, handleUpgradePaywall ignores result, Retention Apple webhook unsigned, authz table says signed wrongly, getAnomalies and dismissAnomaly routes missing, 53 console blocks in Jest.
Discard: corrected_count includes discards (protected test requires it); AccuracySummary can list a food as both over and underestimated; correction_type not validated; learning_store_pg_test.go comment about 'lifts it to the top' is stale (protected).
Swipe signal: not queued, one sent offline is lost. Placeholder names ('Analyzing') stored as original name. Queued confirm signal carries edited values, not the original estimate.
Spotted: each weekly reload makes 7 requests (14 if today not loaded); no date range on server.

## Parked (fix only in its row; full list in KNOWN_ISSUES.md)
- 17/30: backend/MIGRATIONS.md does not list 20260719000001, 20260911000001, 20261130000001.
- 25: scan confirm final 401 not queued; Food tab second refresh loss (needs Isa).
- 30: LUME_ names in 11 older docs; Dockerfile golang unpinned; stale free tier lines in LANDING_REDESIGN 355 and LEGAL_BRIEF 170.
- 20: null or {} Gemini output accepted; Claude legacy model; scan cost unmeasured; failed scans not counted in cap; stale quota comments in scan.go; cap can overshoot in parallel.
- 7, 8, 9, 14a, 19, 26: copy and edge cases.
- Food, gym, goals, integrations, push, RevenueCat PAUSED/EXTENDED/NON_RENEWING/TEMPORARY, 49 id::text queries, schedule sort before LIMIT 30, scan HEIC/WebP check, rate limits untested, 39 npm findings, no CONCURRENTLY guard, hardcoded strings, 243 console lines, two useApi, two near-copy export functions.
- Discard follow-up (round 687) leftovers go here if not fixed.

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json, storekit/. Existing migrations are never edited.

## Decisions (never delete)
- Local Postgres and sandbox keys only. Deploys are Isa's.
- English only at launch. es and fr untouched. Parity: es and fr have no keys missing from en. New strings in en only.
- Onboarding: target optional; calorie floor 1500 (1200 female).
- 402 opens /onboarding/paywall. Deletion: Clerk first, then rows; Clerk 404 counts as deleted.
- AI consent gated on server; Anthropic only when LLM_PROVIDER=claude.
- Only src/lib/billing/purchases.ts imports RevenueCat. Trial only when store says eligible. No price text in Apple messages.
- Retention flag off. No food, body or workout values in analytics. Analytics and notifications off by default.
- Health null when not granted. Snapshots by hand, never -u. Rows 16-17: rollback is forward fix only.
- Scan body 24 MB, image 15 MB decoded. Unknown food figures show en dash, never 0.
- Live AI calls only in row 20, gated by LUME_TEST_LIVE_AI=1, max 30 a day.
- Row 27: growth over 100 MB measured from minute 10. 2 hour run is an owner check.
- Soak exit read as row 31 (10 clean rounds).
- Rounds 604-672: queue and scan decisions as in KNOWN_ISSUES.md. Weekly macros exclude scans under review.
- Rounds 673/674: weekly queued adds and confirms counted once each via shared queuedCreates helper.
- Round 677: direct scan removed before answer: no save, no AI call; no discard sent.
- Round 679: poller stop at sign out chosen over weekly reload: cross-account data leak.
- Round 681: scan delete under wrong account chosen over weekly reload.
- Round 683: weekly totals reload chosen. Queued deletes counted once by withLocalChanges.
- Round 684: full Jest checkpoint chosen over scan sign out fix: narrow runs missed failures.
- Round 685: discard signal only, no row delete. Scan sign out parked (Blocked on Isa).
- Round 686: discards stored as corrections but excluded from confidence band mean and most overestimated list (a discard says the user did not want the food, not that the estimate was wrong).
- Round 687: one allowed follow-up for the flagged discard task. Full Go checkpoint run now; secret check counts matches without printing values.
- Loop limit of 5 numbered steps applied to prompts.
- Rounds 630, 641, 687: Jev suggested stop. Not stopped: exit rule not met.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin (shell defaults to 24). Greps go in bash scripts. Use jest --ci. LUME_TEST_DATABASE_URL is unset; local value points at lume_test_local on 127.0.0.1. Dev builds hide the 429 message. Use a new food id per test where saves are remembered. Narrow runs missed failures: run full Jest after shared changes. A mutation check can pass because a catch hides the error. Never print env key values.

## Next
Round 687: full Go checkpoint and discard tests. Then midnight redraw, queue property tests, full Jest and Go checkpoint.