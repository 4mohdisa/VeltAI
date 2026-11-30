# Lume Loop Notes: Phase 4 (round 709)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. No questions: park owner steps in OWNER_CHECKS_phase4.md. Prompts: max 5 numbered steps, name the branch.

## State
BUILT 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9 (copy), 23 (Maestro, sign in), 31 (soak). Row 28 BUILT by time box.
Clean bug hunt rounds: 0 of 10.
Round 708 checkpoint green: tsc 0 errors, full Jest 404 suites, 2,805 tests, 10 snapshots.
Round 709 (now): on the wire save follow up. One round only, then move on.

## Blocked on Isa (do not retry)
- URGENT: scan model shuts down 1 Dec 2026. gemini-3.5-flash-lite set locally. Needs one live scan by Isa.
- Rotate LUME_TEST_GEMINI_API_KEY (printed in past output). Clear transcript.
- Apply 20261201000002 to hosted Supabase (until then scan food delete 500s). Deploy backend before app.
- Scan removed then sign out before answer: needs design call on queue and poller.
- 403 vs 404 for another user's live food.
- Copy: consent, win back, leaving, target weight, paywall terms, retention message, web legal and FAQ, Terms free tier, Summary gym error.
- Apple and RevenueCat: Retention access, sandbox, product IDs, prices. Push and HealthKit device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account, Maestro.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT.
- Pins: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4.
- Design calls in OWNER_CHECKS_phase4.md: queue keys, idempotency, pool size, migrations, privacy wording.
- Privacy: unsent food names stay in Keychain after sign out until that user returns. Check PRIVACY_DATA.md wording.

## Decisions from Isa
- Scan model APPROVED (gemini-3.5-flash-lite for photo, pipeline, label).
- Unsent saves after expired session: keep, send after sign in; clear only for a different account. Same for deliberate sign out.
- Row 28 stays BUILT. Overrides 1 to 7 stand.

## Open work (row 31, in order)
1. Round 709: on the wire follow up. A write whose first try fails after sign out or session end is queued under the account that began it. Covers food adds, scan confirms, workouts, direct edits and deletes, and the PATCH after an edited add or confirm. One round only.
2. Bug hunt rounds 710 on, one method per round (read code, Maestro, property tests, diff review, verify). Exit: 10 clean rounds in a row, all gates green.

## Parked (full list KNOWN_ISSUES.md; fix only in its row)
- Sign out: saveScannedItem drops confirm on 401 (scan.ts). hydrateFoodLog has no session check. Workout after another sign in counts under that account (queue.ts ~191). Plan and preferences show saved or failed after sign out. ARCHITECTURE.md says edits to a server food are not queued (out of date). Two sign out test titles out of date.
- Queue: add counted twice until replay; add during week load can go missing; pipeline timeout where server took scan; gym/session.tsx:655 replace stacks tabs; already_checked_in not tied to date; scan confirm no version check; server 4xx on confirm drops unsent changes; label scan drops fibre, treats ml as g. Queue property test misses 401, 404, 409, 5xx, restarts, gym sequences.
- Discard: corrected_count includes discards (protected test); AccuracySummary lists a food as over and under; discard signals lost offline.
- Midnight: Nutrition past-day meals in Meals today; weekly chart reads week twice; Summary Macros 0 on past day; GET /api/gym/today sends no date; workout across midnight saved under new day.
- Other: Retry-After unread; search with both sources down looks like no results; AU table macros as 0; Retention Apple webhook unsigned; getAnomalies and dismissAnomaly routes missing; 53 console blocks in Jest; 49 id::text queries; 39 npm findings; migrations doc missing 20260719000001, 20260911000001, 20261130000001; null or {} Gemini output accepted; scan cost unmeasured; failed scans not counted in cap.

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json, storekit/. Existing migrations never edited.

## Decisions (never delete)
- Local Postgres and sandbox keys only. Deploys are Isa's.
- English only at launch. es and fr untouched. Parity: es and fr have no keys missing from en. New strings en only.
- Onboarding: target optional; calorie floor 1500 (1200 female).
- 402 opens /onboarding/paywall. Deletion: Clerk first, then rows; Clerk 404 counts as deleted.
- AI consent gated on server; Anthropic only when LLM_PROVIDER=claude.
- Only src/lib/billing/purchases.ts imports RevenueCat. Trial only when store says eligible. No price text in Apple messages.
- Retention flag off. No food, body or workout values in analytics. Analytics and notifications off by default.
- Health null when not granted. Snapshots by hand, never -u. Rows 16-17: rollback is forward fix only.
- Scan body 24 MB, image 15 MB decoded. Unknown food figures show en dash, never 0.
- Live AI calls only in row 20, gated by LUME_TEST_LIVE_AI=1, max 30 a day.
- Row 27: growth over 100 MB measured from minute 10. 2 hour run is an owner check. Soak exit read as row 31.
- Queued writes counted via shared queuedCreates helper and withLocalChanges. Weekly macros exclude scans under review.
- Direct scan removal sends no save or discard; poller stops at sign out; discards excluded from confidence mean.
- React Compiler on in Jest for app source only (scripts/jest-transform.js).
- Hooks take optional end day; useToday not re-read mid workout.
- Round 705: queue entries carry account id; legacy entries dropped on purge.
- Round 707: five in flight fixes stand; queueAccount, queueSession exported from queue.ts.
- Jev suggested stop at rounds 630, 641, 687, 704. Not stopped: exit rule not met.
- Scan-then-sign-out stays blocked.
- Prompts capped at 5 numbered steps after loop rejection.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin (shell defaults to 24). Use jest --ci. Full Jest after shared changes; narrow runs miss failures. LUME_TEST_DATABASE_URL points at lume_test_local on 127.0.0.1. New food id per test where saves are remembered. Timezone env: src/__tests__/mocks/timeZoneEnvironment.js (Adelaide). Never print env values.

## Next
Round 709 on the wire follow up. Then bug hunt from round 710.