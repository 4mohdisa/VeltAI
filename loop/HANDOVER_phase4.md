HANDOVER, loop/phase4, after round 749

ROWS
From the earlier handover, not rechecked: 36 of 39 BUILT. PARTIAL: 9 (copy), 23 (Maestro, sign in), 31 (soak). Owner check pending: 20, 26, 27.

IN PROGRESS
Row 31 item 5: late read and shape guards. Gym reads done; energyRange, energy.ts, aiBrain remain.

DONE (row 31, 736 to 749)
- Notification settings survive failed Keychain reads.
- Daily reminders: skip unread settings, rerun after a change, stop and clear at sign-out.
- Launch Keychain reads limited to 1 second; late token restores the session.
- First food edits and deletes queue on no answer, 401, 408, 429, 5xx or unreadable 2xx.
- Replay no longer causes self conflicts; late refresh no longer restores old values.
- Gym reads drop late or wrong-shaped answers.

CHECKED
Last full run, round 746 (repeat of 745): tsc 0; Jest 419 suites, 3,231 tests. Round 749: tsc 0; 329 suites, 2,183 tests. Rounds 747 to 749 have had no full run. Go, simulator, device not run.

FILES
src/lib/settings/store.ts; src/lib/notifications/daily.ts; src/lib/storage/launchRead.ts; src/lib/auth/{tokenCache,ClerkBridge}; src/lib/data/{session,gymShapes,gymRange,gymSchedule,hooks,mutations}.ts; src/lib/offline/queue.ts.

DECISIONS
- isRetryable alone decides what edits and deletes queue; other 4xx dropped. Round 747 replaced round 744's rule.
- Queued edits and deletes replay independently, so one failing holds nothing up.
- PATCH sends no Idempotency-Key; version and saved tries recognise own saves.
- storeInSession moved to session.ts to avoid a circular import.
- Wrong-shaped or late answers count as failed reads, never as empty.

GOTCHAS
Node 22; jest --ci, never -u; no git. _layout.tsx off limits. launchOffline holds a known bug as test.failing. Use timeZoneEnvironment.js for Adelaide. hooks.ts has no shape check; use readInSession. zsh does not split unquoted variables.

ISA
- Apply 20261201000002 to hosted Supabase before shipping: otherwise photo scan deletes stay hidden, still counted, retrying.
- Offline launch: Clerk cache and _layout.tsx approval.
- Real iPhone Keychain check.
- From earlier handover: rotate Gemini key; deploy backend discard change; review "owner review pending" lines in DECISIONS.md.

NOT FIXED
- Always-failing edits or deletes retry silently.
- Failed Keychain deletes ignored; settings could reach next account.
- Analytics buffer overwritten after failed read (not rechecked).
- Late session restore tried once; manual sign in afterwards untested.
- Signed-out foreground schedules default reminders.
- Mounted screens keep loaded data through account switch.
- Sheet opened before own edit lands can undo it.
- Leaving and feedback screens lack shape checks.

NEXT
Full checkpoint (747 to 749), then item 5 part 2: energyRange.ts with readInSession.