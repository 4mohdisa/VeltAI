HANDOVER, loop/phase4, 1 Dec 2026 (after the round 683 checkpoint)

ROWS
36 of 39 BUILT as handed over; no status changed since. PARTIAL: 9 (copy), 23 (Maestro, sign in), 31 (soak). Owner check pending: 20, 26, 27. Row 28 is BUILT by time box.

IN PROGRESS
Nothing half done.

DONE (Row 31, this session)
- Scan removed before the pipeline answers: server row deleted once, never polled.
- Swiped session scan (failed, analysing, confirm queued): row deleted once, poller stopped.
- Direct scan whose row is removed: not run or not saved.
- Sign out or expired session stops scan pollers.
- Weekly macros: count queued adds, confirms, edits and deletes; skip unconfirmed scans; reload on change.

CHECKS
Full Jest 389 suites, 2,732 tests pass; tsc 0. Go not run this session. Simulator not run.

FILES
src/lib/data/{mutations,scan,scanPoller,hooks}.ts; src/lib/auth/resetRegistry.ts; src/lib/offline/queue.ts; src/__tests__/data/{scanDiscard,scanSwipe,scanDirectRemoved,scanSignOut,weeklyMacros,weeklyMacrosQueued}.test.ts; src/__tests__/render/weeklyMacrosReload.render.test.tsx.

DECISIONS
- All removals go through deleteFoodItem; deleteServerFood sends each id once.
- A delete waits for a confirm in flight.
- Direct scan removal sends no discard: no server row, no estimate seen.
- Ready scans never count (countsInTotals).
- Failed weekly reload reuses the last rows.
- photoScan.render test now expects no save when the row is gone; PendingSyncBanner test mock widened.

GOTCHAS
Use Node 22 (~/.nvm/versions/node/v22.23.5/bin). zsh does not split variables: use bash scripts. Narrow test runs twice missed failures: run full Jest after shared changes. A mutation check can pass because a catch hides the error. Launch with scan code loaded by appState not checked on a device.

ISA
Scan model listed to shut down 1 Dec (not checked). Apply 20261201000002 to hosted Supabase; until then deleting a photo scan food fails there. Keep or clear unsent saves after an expired session. 403 vs 404.

NOT FIXED (by reading)
- Scan removed, then sign out before its answer: delete goes out under the next session or its queue.
- Late pipeline refusal after sign out shows a paywall or limit message.
- App closed, or answer lost, after removal: row returns.
- Lost reply add counts twice until replay.
- First try add missing from week until it lands or queues.
- Weekly reload makes 7 requests, sometimes 14.
- Meal reminders ignore queued changes and unconfirmed scan status.
- Swipe sends no discard signal; removed failed scan counted in analytics.
- Older: KNOWN_ISSUES.md; held conflict edit lost on restart; scan confirm has no version check.

NEXT
Scan removed, then sign out before its answer.