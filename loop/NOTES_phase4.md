# Lume Loop Notes: Phase 4 (round 812)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. No questions: park owner steps in OWNER_CHECKS_phase4.md.

## State
BUILT 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9 (copy), 23 (Maestro sign in), 31 (soak). Row 28 BUILT by time box.
Round 811 checkpoint green: tsc 0, Jest 429 suites, 3,726 tests, 18 act warnings. Worker exit warning still open (likely aiBrain.reads.test.ts from round 798).
Clean bug hunt rounds: 0 of 10.
Prompt rule: one screen or one component group per round, max 5 numbered steps (loop limit). Name loop/phase4. A rejected prompt is rewritten at once.

## Blocked on Isa (do not retry)
- RELEASE BLOCKER: apply 20261201000002 to hosted Supabase before row 31 item 3 ships.
- URGENT: scan model shuts down 1 Dec 2026. Needs one live scan by Isa.
- Rotate LUME_TEST_GEMINI_API_KEY (printed earlier). Clear transcript.
- Deploy backend (discard change) before app.
- Design calls: scan removed then sign out; 403 vs 404 for another user's live food; queue keys, idempotency, pool size, migrations, privacy wording.
- Copy: consent, win back, leaving, target weight, paywall terms, retention message, web legal and FAQ, Terms free tier, Summary gym error.
- Apple, RevenueCat, store, tooling: Retention access, sandbox, product IDs, prices, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; drop of another account's write after sign in; onboarding answers cleared on sign in; AUTH_DISPATCH_DESIGN.md and eight DECISIONS.md lines; launch links may drop the screen they name.
- Accept Clerk __experimental_resourceCache for offline launch (PRIVACY_DATA.md needs a line).
- Pins: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4.
- Privacy: unsent food names stay in Keychain after sign out until that user returns.
- Owner checks: real iPhone Keychain launch; real Clerk sign in, revoked session, 30 min airplane mode return.
- AI consent: existing users asked once more after the account keyed update.
- Decided, awaiting Isa's review: failed consent save after leaving the screen reports in the same account only.

## Decisions (compressed)
- Local Postgres and sandbox keys only. Deploys are Isa's.
- English only. es and fr untouched. New strings en only.
- Onboarding: target optional; calorie floor 1500 (1200 female). 402 opens /onboarding/paywall.
- Deletion: Clerk first, then rows; Clerk 404 counts as deleted.
- AI consent gated on server. Live AI only in row 20, LUME_TEST_LIVE_AI=1, max 30 a day.
- AI consent per account: owner, choice, time, version. Old '1', missing or other owner = not given.
- acceptAiConsent returns true only when stored; false when user left or signed out.
- Only src/lib/billing/purchases.ts imports RevenueCat. Trial only when store says eligible. No price text in Apple messages. Retention flag off.
- No food, body or workout values in analytics. Analytics and notifications off by default.
- Health null when not granted. Snapshots by hand, never -u. Rows 16-17: rollback is forward fix only.
- Scan body 24 MB, image 15 MB decoded. Unknown food figures show en dash, never 0.
- Writes kept under starting account on 5xx, 429, 408, timeout, lost connection or 401; other 4xx not kept. Late reads after sign out or switch dropped.
- Keychain: failed read is not nothing saved; saves re-read first. Null token does not end session; only server 401 does.
- Launch links go to gate first and may drop the named screen.
- Prompt is recorded when the chip shows. Host returns false only for a failed send.
- Direct account switch: stores empty for food, gym, user, settings; signed-out entries kept.
- Account switch pattern: hooks clear data and error, set loading and read again. Done in energy.ts, energyRange.ts, gymRange.ts, gymSchedule.ts, aiBrain.ts, useWeeklyMacros, useHydration, insights.tsx. No shared helper yet (needs Isa's approval).
- Flag rule: one follow-up per flagged task; never two closing-check rounds in a row. Leftovers parked.
- Jev signals: advisory only; not mentioned to Claude Code.
- Round 812: teardown of aiBrain.reads.test.ts before privacy.tsx. Reason: open handles make later full runs unreliable.

## Open work (row 31)
1. Offline launch: waits for Clerk cache approval.
2. Server 401 on a token Clerk accepts never ends session. Sign in after offline launch may loop (untested).
3. Link before gate answers may open screen while unknown. Strava return has no screen while running.
4. Analytics buffer overwritten after failed read.
5. Failed Keychain delete at sign out ignored. Notification settings could reach next account.
6. Memory-only saves lost if Keychain unreadable until app closes.
7. Onboarding restarts at Welcome after failed read.
8. Held edits lost on restart after real conflict. Sending twice may run server learning twice.
9. Late session restore tried once; no network keeps app signed out until relaunch.
10. Malformed 2xx reply to a saved send invites duplicate (chip and three forms).
11. Direct switch skips rest of resetAllStores: analytics, notification settings, reminders, feature use, scan pollers may carry over.
12. Feedback and leaving screens: text or reason from A stays after direct switch.
13. AI consent: privacy.tsx next (round 813).
14. useAIQuery 'unavailable' state stays after a switch until next question.
15. Signing out changes session before Clerk ends it: a mounted card may read as the leaving user once.
16. Sub-millisecond read after direct switch can get A's data before queue reports the new account.
17. Food tab does not notice consent given or withdrawn elsewhere in the same account until remount (Insights does).
18. privacy.tsx: a dropped consent withdrawal after account change resolves as success and may show the success toast to the next account. revokeAiConsent() must report a dropped answer, as acceptAiConsent() does.

## Parked (full list KNOWN_ISSUES.md; fix only in its row)
Brain profile card ignores isError; Today energy card shows no error; training screen shows no error. 18 act warnings. 342 console.error, 115 console.warn in Jest. Sign out: workout after another sign in counts under that account (queue.ts). Plan and preferences show saved or failed after sign out. ARCHITECTURE.md out of date. Saved food changes and streak freezes never use queue. Scan confirm: Save all opens rating prompt before confirm answered. Discard: corrected_count includes discards. Midnight: Nutrition past-day meals; GET /api/gym/today sends no date. Retry-After unread; search with both sources down looks like no results; Retention Apple webhook unsigned; getAnomalies hides failures; dismissAnomaly route missing; 49 id::text queries; 39 npm findings. Foreground while signed out schedules default reminders. gymShapes.ts rename to energyShapes.ts. Always-failing edit or delete retries silently. Unknown feedback category has blank title. Prompt not stored: form throttle ends on unmount. Chip send failing before its prompt save lands: prompt stays recorded. Unset LUME_TEST_DATABASE_URL: db:reset refuses, TestPG skips silently. Settings reset also resets units and language in memory. Queue reports new account only after Keychain save. Account switch block repeated in six files: shared hook candidate in session.ts (needs approval). PHASE4_ROWS.md lacks notes for rounds 774 to 785, 790, 796 to 800, 804, 807 to 812 (housekeeping, later round).

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin (shell defaults to 24). jest --ci, never -u. Full Jest at checkpoints. LUME_TEST_DATABASE_URL points at lume_test_local on 127.0.0.1. Timezone mock: src/__tests__/mocks/timeZoneEnvironment.js (Adelaide). Render tests are *.render.test.tsx. Offline, Clerk getToken returns null. No git commands by Claude Code. launchOffline known bug is test.failing. Held requests must be answered or Jest waits about 15s. Wrap account changes in act. React Compiler drops dependencies a useCallback does not use.

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json, storekit/. Existing migrations never edited. src/app/_layout.tsx not in scope without Isa's approval.

## Next
Round 812: aiBrain.reads.test.ts teardown, then rerun focused Jest and confirm the worker warning is gone (this prompt). Round 813: privacy.tsx (item 18 and consent re-ask on account change). Then item 10 malformed 2xx duplicate, then Brain card isError, then bug hunt rounds, one method per round. Next full Jest at the next checkpoint. Exit rule: 10 clean bug hunt rounds in a row, all gates green.