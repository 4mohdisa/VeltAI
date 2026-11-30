# Lume Loop Notes: Phase 4 (round 726)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. No questions: park owner steps in OWNER_CHECKS_phase4.md. Prompts: max 5 numbered steps, ONE task per prompt, must state the branch rule.

## State
BUILT 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9 (copy), 23 (Maestro, sign in), 31 (soak). Row 28 BUILT by time box.
Clean bug hunt rounds: 0 of 10.
Round 725: deep link launch gate fix built (new +native-intent.tsx, 10 render tests). Full gates not run. Round 726 is its one follow up.
Round 724: full Jest (412 suites, 3,053 tests) and lint green, tsc 0.

## Blocked on Isa (do not retry)
- URGENT: scan model shuts down 1 Dec 2026. gemini-3.5-flash-lite set locally. Needs one live scan by Isa.
- Rotate LUME_TEST_GEMINI_API_KEY (printed in past output). Clear transcript.
- Apply 20261201000002 to hosted Supabase (until then scan food delete 500s). Deploy backend before app.
- Scan removed then sign out before answer: needs design call on queue and poller.
- 403 vs 404 for another user's live food.
- Copy: consent, win back, leaving, target weight, paywall terms, retention message, web legal and FAQ, Terms free tier, Summary gym error.
- Apple and RevenueCat: Retention access, sandbox, product IDs, prices. Push and HealthKit device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account, Maestro.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; drop of another account's write after sign in (rounds 709, 710); onboarding answers cleared on sign in (round 716); wiring and offline rule from round 722 (AUTH_DISPATCH_DESIGN.md and the seven DECISIONS.md lines marked owner review pending); launch links may drop the screen they name (round 725).
- Pins: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4.
- Design calls in OWNER_CHECKS_phase4.md: queue keys, idempotency, pool size, migrations, privacy wording.
- Privacy: unsent food names stay in Keychain after sign out until that user returns. Check PRIVACY_DATA.md wording.

## Decisions from Isa
- Scan model APPROVED (gemini-3.5-flash-lite for photo, pipeline, label).
- Unsent saves after expired session: keep, send after sign in; clear only for a different account. Same for deliberate sign out.
- Row 28 stays BUILT. Overrides 1 to 7 stand.

## Open work (row 31)
1. Round 726: follow up on 725 (full Jest, tsc, lint). One round only.
2. Edit saved but answer lost, then next edit gets 409 against itself. Needs stored record of each try sent. Design first, then a round.
3. Keychain read that fails once reads as no answers, so next save overwrites good ones.
4. Later: reads outside hooks.ts (gymRange, energyRange, gymSchedule, aiBrain). Saved value of right type but unknown still accepted.
5. Spotted: server rejecting a token Clerk accepts never ends the session (401 path). Launch gate trusts local completed flag over the server. User still in onboarding becomes signedIn after a successful refresh.
6. Spotted from 725: a link to the running app that arrives before the gate answers may open its screen while unknown (untested). Protected screens have no guard for links to a running app. Strava return has no screen while running.
7. Owner check: sign in on a device with real Clerk, revoked session, return after 30 minutes in airplane mode.

## Parked (full list KNOWN_ISSUES.md; fix only in its row)
- Sign out: workout after another sign in counts under that account (queue.ts). Plan and preferences show saved or failed after sign out. ARCHITECTURE.md out of date. Two sign out test titles out of date. Saved food changes and streak freezes never use the queue. Nothing dispatches SIGNED_IN, COLD_START or ONBOARDING_COMPLETED in the machine by design (DECISIONS.md).
- continueAfterAuth in signup.tsx has no late 401 check.
- Scan confirm: Save all gives haptic and opens rating prompt before confirm is answered. A refused food add stays on screen as logged.
- Queue: add counted twice until replay; add during week load can go missing; pipeline timeout where server took scan; gym/session.tsx:655 replace stacks tabs; already_checked_in not tied to date; scan confirm no version check; server 4xx on confirm drops unsent changes; label scan drops fibre, treats ml as g; kept edit vs newer queued edit uses older values.
- Discard: corrected_count includes discards (protected test); AccuracySummary lists a food as over and under.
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
- Queue entries carry account id; legacy entries dropped on purge. Another account's sign in drops the first account's unsent writes.
- Round 709: writes keep under starting account on 5xx, timeout, lost connection or 401; 4xx not kept; another account's write dropped.
- Round 710: scan confirm 401 queued; API client stops re-send when account changed.
- Round 711: queued edit stays queued when follow up PATCH meets 429 or 5xx.
- Round 712 to 714: late reads after sign out or account change dropped (storeInSession).
- Round 715: late 401 after account switch must not end the new account's session.
- Round 716: onboarding answers bound to the account that gave them.
- Round 717: appState silent check and refresh follow the same account rule.
- Round 718: corrupt or wrong shape lume.onboarding reads as no answers; bad value ignored, not deleted.
- Round 719: launch gate no longer hangs on corrupt onboarding.
- Round 722 as built (owner review pending): SIGNED_IN, COLD_START, ONBOARDING_COMPLETED dispatched; machine does not route on them; offline null token does not end a session, only a server 401 does.
- Round 723: null token during refresh does not end the session; only a server 401 does. Shared isLive check in ClerkBridge.
- Round 724: follow up for 723 done, green. Flag rule: one follow up per flagged task.
- Round 725 as built (owner review pending): launch links go to the gate first and may drop the screen they name. Links to a running app keep their screen.
- Round 726: follow up on 725 is the one allowed follow up for its flag.
- Jev suggested stop at 630, 641, 687, 704, 714, 718; ask at 719 to 721. Not stopped: exit rule not met. Ask forbidden by Isa; design calls made here.
- Round 720: one-task checkpoint after a prompt covered more than one component.
- Scan-then-sign-out stays blocked.
- Prompts capped at 5 numbered steps and one task, and must state the branch rule.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin (shell defaults to 24). Use jest --ci. Full Jest after shared changes. LUME_TEST_DATABASE_URL points at lume_test_local on 127.0.0.1. New food id per test where saves are remembered. Timezone env: src/__tests__/mocks/timeZoneEnvironment.js (Adelaide). Never print env values. Render tests must be *.render.test.tsx. No fast-check.

## Next
Round 726: follow up on 725 (gates). Then edit-then-409 design (round 727). Bug hunt methods continue (Maestro, diff review, verify, read code).