HANDOVER: loop/phase4, Row 31 soak, rounds 267 to 281

Rows
No status word changed in PHASE4_ROWS.md. Row 31 stays in soak. The Row 31 log (line 43) has lines for rounds 267, 268, 270, 271, 273, 274, 275, 276, 277 and 278. There is no line for 272 or 281, and none for the checkpoints. Nothing is in progress.

Built
- Property tests on the offline queue (src/lib/offline/queue.ts) in src/__tests__:
  - queueReplayDiscard.property.test.ts
  - queueSequenceResume.property.test.ts
  - queueAccountSwitch.property.test.ts
  - addUnread.property.test.ts
  - amendDiscardUnread.property.test.ts
  - rebaseUnread.property.test.ts
- Shared test helpers in src/__tests__/helpers:
  - unreadQueue.ts (storeUnread, read control), used by the last three files above.
  - faultyServer.ts now passes the request path to the fault picker.
- Back fallback fixed with closeOrFallback('/(tabs)/food') from src/lib/nav.ts:
  - src/app/food/history.tsx (day row), tested in render/foodHistoryBackFallback.
  - src/app/food/calendar.tsx (day pick and 3 Close buttons), tested in render/foodCalendarBackFallback.

Last full gate (round 279)
tsc 0, Jest 677 suites and 5,820 tests, lint 0, Go race 50 packages ok. Round 280 confirmed the same app numbers.

Decisions
- Queue bugs are pinned with test.failing for Isa, not fixed:
  - amendQueued, discardQueued and rebaseQueued look up writes in memory only, so a change to an unread write is lost (rounds 272 and 273).
  - addUnread drops the stored write's edits when it joins two writes under one key.
- quick-add.tsx:123 and gym/session.tsx:472 keep their own canGoBack branches on purpose. With nothing behind, the screen stays open after a save. Tests pin this.
- Kill-mid-send tests only cover replays. The first-try kill gap in runOrQueueSequence (queue.ts around lines 254 to 323) is parked.

Waiting on Isa
- How to fix the unread amend, discard and rebase loss and the edits merge.
- The first-try kill gap.
- Confirm decision 9b (it isn't written down in the repo): a different account signing in drops the other account's queued writes.
- After a save from a deep link, stay on the screen or go to the tab?
- Earlier items: Goals "Add measurements" opens onboarding; analytics 402 loses funnel events.

Gotchas
- Use Node 22 (the shell defaults to 24) and TZ=Australia/Adelaide. Pass Jest file lists through xargs in zsh. Never use pgrep -fl. Never run Prettier on whole files.
- The Pick type from seededPick shadows TypeScript's Pick.
- The global expo-router mock is in render/setup.ts. Spy on router.canGoBack per test.

Spotted, not fixed
- The storage key 'lume.offline.queue' is typed out in 8 test files; queue.ts keeps it private. Exporting it needs a round that allows src/lib changes.
- When addUnread joins, it replaces the newer write's version with the older stored one.
- Earlier list unchanged: duplicated helpers, WeekEnergyCard ignores a language change, a refused delete comes back with no message.

Next
Export the queue storage key, or add it to STORAGE_KEYS, and use it in place of the hand-typed copies.