HANDOVER, loop/phase4, after the checkpoint following Insights consent

ROWS
PHASE4_ROWS.md says 36 of 39 built (not rechecked). PARTIAL: 9, 23, 31 (9 from the earlier handover). Owner check pending: 20, 26, 27 (earlier handover; 26 seen this session).

IN PROGRESS
Nothing half-done.

DONE SINCE 788
- Item 11 (row 31), all listed hooks: on account change clear, set loading, read again. Direct A to B switch empties stores (session.ts).
- Item 14 (row 5): consent record names its owner; others count as not given.
- Food tab and Insights ask again on account change. Consent screen: failed save shows notice, or toast if left; dropped silently if the account changed.

CHECKED
Last full run: tsc 0; Jest 429 suites, 3,726 tests; 18 act warnings. ESLint: Insights files only. Go, simulator, Maestro, device not run.

FILES
src/lib/data/{session,energy,energyRange,gymRange,gymSchedule,aiBrain,hooks}.ts; src/lib/ai/consent.ts; src/lib/offline/queue.ts; src/app/{ai-consent,insights}.tsx; src/app/(tabs)/food.tsx; src/__tests__: aiBrain.reads, aiConsent, *accountSwitch*, render/{insightsConsent,foodConsentAccountSwitch,hydrationErrorState}.

DECISIONS
- Most hooks follow queueSession; hooks.ts, Food and Insights follow queueAccount. A useHydration read during the sign-out purge would refill cleared stores.
- Insights asks only when focused, never after sign-out: replace() acts on the front screen.
- Existing consenters are asked once more. Owner is "local" only with no Clerk key.
- No shared switch helper without Isa's approval.

GOTCHAS
Node 22; jest --ci, never -u; no git. React Compiler drops dependencies a useCallback doesn't use (Insights reads account on purpose). __resetForTests clears queue listeners, including session.ts's. Held requests must be answered, or Jest stays open 15s. Wrap account changes in act.

NOT FIXED
- Worker exit warning; aiBrain.reads.test.ts (round 798) likely, not proven only cause.
- privacy.tsx keeps its consent answer; may toast success for a dropped withdrawal.
- Food misses consent changed elsewhere in the same account.
- Direct switch: B's data arriving before the queue reports is cleared; feedback and leaving inputs stay.
- PHASE4_ROWS.md lacks notes: 774 to 785, 790, 796 to 798, most rounds since 801.
- Carried over: malformed 2xx duplicate; Brain card isError; loop/NOTES_phase4.md list.

ISA (earlier handover)
Apply 20261201000002 to hosted Supabase; _layout.tsx and offline launch approval; iPhone Keychain check; rotate Gemini key; deploy backend discard change; DECISIONS.md reviews.

NEXT
Fix aiBrain.reads.test.ts teardown, rerun full Jest; then privacy.tsx. Clean bug hunt count was 0 of 10 at 788; no bug hunt rounds since.