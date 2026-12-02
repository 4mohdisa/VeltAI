LUME HANDOVER: loop/phase4, after round 990

Rules: work only on loop/phase4. Confirm the branch by reading .git/HEAD, and run no git commands. Use Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Run Jest with --ci, never -u. English only: never touch es or fr. Tests go under src/__tests__, never under src/app. No simulator or Maestro until row 23 (Maestro is not installed). Never use port 8081. For timeouts use perl -e 'alarm N; exec @ARGV'.

Rows: no row changed status this session.
- Row 31 (bug hunt): PARTIAL. Exit needs 10 clean hunt rounds.
- Row 32 (launch errors): BUILT, owner check pending.

Clean rounds this session: 984 (goals), 987 (leaving), 990 (integrations). Rounds 985 and 988 were gate checks, so they don't count.

Last full checkpoint (979): tsc 0 errors, 464 suites and 4,308 tests passing.

Built this session:
- src/app/profile/integrations.tsx
  - Closes the provider page on an account switch.
  - Each provider has its own busy state.
  - ago() shows "at an unknown time" for an unreadable date (new en key profile.integrations.syncTimeUnknown, on the English-only list in localeParity.test.ts).
  - Waits for the backend's /success or /error return, so /error shows the connectFailed toast.
- src/app/profile/delete-account.tsx: a delete answered after another account signed in shows no toast and no ACCOUNT_DELETED. Its own sign-out still finishes the flow.
- Tests:
  - render/integrationsBusy, integrationsAgo.properties, deleteAccountSwitch
  - a seeded walk added to integrationsAccountSwitch
  - unitsMacros.properties, unitsDisplay.properties

Decisions:
- The delete guard compares accounts, not sessions, because deleting A's account can end A's session before the answer arrives.
- Seeded walks stand in for Maestro until row 23.
- Same-frame double taps that only repeat a request are not bugs.

Gotchas:
- Source-text pins: phase14Regression pins the delete-account order and its failure branch.
- APP_SCHEME reads as an empty string in render tests, so build URLs from it.
- Press handlers that return promises: call them without awaiting, or Jest hangs.
- Integration screens import React Native, so their tests must be *.render.test.tsx.

Needs Isa:
- Macro split: a heavy body on a low target gets more protein than the target holds. Pinned as test.failing in unitsMacros. Client and backend derive.go must change together.
- The shared useSendOnce hook. The Connect double tap can open two sign-in pages.
- What goals.source should mean. savePlan sends 'onboarding' from Profile, and the server stores any text.
- Typed-number parsing: "1,234", "70abc", a pasted "-5".
- Expo SDK 57, npm audit, es and fr text.

Spotted, not fixed (full list in loop/NOTES_phase4.md):
- The Strava and WHOOP error return doesn't say why it failed (backend).
- The delete screen isn't keyed by session.
- Float rounding is half-down at some boundaries (1.15 kg shows 1.1).
- Hermes date parsing differs from Node for non-ISO strings.

Next: add the savePlan test for a switch during the body-metrics read; the save must never be sent (src/lib/data/mutations.ts:777).