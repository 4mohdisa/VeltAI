HANDOVER, loop/phase4, 30 Nov 2026 (after round 621)

ROWS (read from PHASE4_ROWS.md)
PARTIAL: 9, 20, 27, 31. DIFFERENT: 23, 28, 30. All others BUILT. 6b became BUILT this session; 14a confirmed BUILT by time box.

IN PROGRESS
Nothing half done. loop/NOTES still lists 23 and 25 as PARTIAL.

DONE
31: queued workouts survive restart; refused workouts leave the store at once, with a toast on first save; a 401 workout is queued.
25: quick add and label scan queue a 401 (queueExpired, off by default); queue toasts in en.json.
20: scan model from LUME_GEMINI_SCAN_MODEL, default gemini-2.5-flash.
14a: feature_rated from chip and Help form. Parked: Ask me switch, don't ask again, npm run feedback.
6b: mid-session 402 shows reason copy.

CHECKS
Full Jest last run round 616: 374 suites, 2,519 tests passed. Since then only targeted tests; tsc 0 in 621. Simulator not run; Go Postgres tests skipped.

FILES
src/lib/offline/queue.ts; src/lib/data/{mutations,gymStore,hooks,mappers}.ts; src/lib/billing/upgradePrompt.ts; src/lib/analytics.ts; backend/internal/{config,analytics}; src/__tests__/data/.

DECISIONS
Local row id is the queue key. Sign-out empties the queue; saves on the wire then are never queued. workout_logged counts when the server has it. feature_rated counts after save, never the note. Label scan keeps its own queued toast. 500 still queues. English only: en-only keys go in ENGLISH_ONLY.

GOTCHAS
Node 22. No git, jest -u or Prettier --write. zsh: use xargs, not $F. Backend rejects unknown event names, whole batch: deploy it before the app. useApiHarness doesn't fit saves; use foodServerMock.

ISA
Scan model (default listed to shut down 1 Dec). Privacy wording (21 events). Free tier in Terms, web legal, FAQ. Keep unsent saves after an expired session? Older list in OWNER_CHECKS_phase4.md.

NEXT
Row 9 (leaving copy blocked on Isa); full Jest.

NOT FIXED
401 lost for logMeal and scan confirms; refresh doesn't replay; "back online" wording; success toast before server answers; refused exercise silent on first save; lost reply shows twice; unsynced order; yesterday's refused workout may stay counted; FeatureRatingForm can double send if saving the prompt throws; handleUpgradeRequired ignores paywall result; secrets scanner skips unreadable files and placeholder words; CONFIG.md and AI_COSTS.md say daily limit 40, code 20; stale free scan comments; act warnings.