HANDOVER, loop/phase4, after round 717

ROWS
36 of 39 BUILT as handed over; none rechecked or changed. PARTIAL: 9 (copy), 23 (Maestro, sign in), 31 (soak). Owner check pending: 20, 26, 27. Row 28 BUILT by time box.

IN PROGRESS
Nothing half done.

DONE (Row 31, rounds 703-717)
- Queue property and fault tests.
- Unsent saves outlive sign out or expiry, same account only, including first tries on the wire.
- 401 edits, deletes and scan confirms queue; refused confirms return to review.
- API client never resends a 401 as another account.
- Late answers dropped: hooks.ts reads, paywall, launch gate, session check, refresh.
- Onboarding answers bound to one account.

CHECKED
Round 717: tsc 0; full Jest 410 suites, 2,990 tests. Not run: simulator, real Clerk, lint, Go.

FILES
src/lib/offline/queue.ts; src/lib/data/{mutations,hooks,scan}.ts; src/lib/api.ts; src/lib/auth/{ClerkBridge,appState,resetRegistry}; src/lib/stores/onboarding.ts; src/app/index.tsx; src/app/onboarding/paywall.tsx; src/__tests__/queue*Properties.test.ts, helpers/{faultyServer,seededPick}.ts.

DECISIONS
- DECISIONS.md, round 705: another account's sign in removes earlier unsent writes; account deletion clears all; ownerless writes drop.
- Reuse storeInSession (hooks.ts), beginWrite/keepWrite (queue.ts).
- signup.tsx lacks the check: the account may not be recorded yet.
- Direct edit/delete on 429/5xx not queued (500 pinned).

GOTCHAS
Node 22; jest --ci, never -u; zsh does not split variables. Queue is src/lib/offline. Render tests must be *.render.test.tsx. No fast-check.

ISA
Confirm: write failing after another sign in is dropped. Earlier: rotate Gemini test key, clear that transcript; apply 20261201000002 to hosted Supabase; deploy backend discard change. Scan model shutdown, 1 Dec, unchecked.

NOT FIXED
- Nothing dispatches SIGNED_IN/COLD_START/ONBOARDING_COMPLETED, so mid-use 401 and 30 minute check do nothing in the machine. DECISIONS.md forbids ClerkBridge dispatching SIGNED_IN.
- Lost-answer edit then next edit: self 409.
- Corrupt lume.onboarding seems to hang launch.
- Refused add stays shown; Save all prompts and counts early; workout_logged may count under next account.
- Saved foods and freezes never queue; plan/preferences messages after sign out.
- PRIVACY_DATA.md unchecked for Keychain saves; ARCHITECTURE.md and two test titles stale.
- Unchecked: gymRange, energyRange, gymSchedule, aiBrain late answers.
- Also the previous handover's list and KNOWN_ISSUES.md.

NEXT
Decide how the machine learns of sign in.