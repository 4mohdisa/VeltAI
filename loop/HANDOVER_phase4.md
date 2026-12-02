LUME HANDOVER: loop/phase4, after round 1009

Rules: work only on loop/phase4. Confirm the branch by reading .git/HEAD, and run no git commands. Use Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Run Jest with --ci, never -u. English only: never touch es or fr. Tests go under src/__tests__, never under src/app. No simulator or Maestro until row 23. Never use port 8081. For timeouts use perl -e 'alarm N; exec @ARGV'. Don't edit NOTES_phase4.md or PHASE4_ROWS.md unless asked; the loop updates them.

Rows: none changed status. Row 31 (bug hunt) is PARTIAL; exit needs 10 clean rounds in a row. Row 32 is BUILT, owner check pending.

Last checkpoint (1006): tsc 0 errors; 476 suites and 4,356 tests passing.

Clean rounds: 993, 995, 996, 1000, 1004, 1009.

Fixed rounds, each with a new render test:
- Same-frame double tap sent twice or showed two toasts:
  - 997 src/app/profile/account.tsx
  - 998 preferences.tsx
  - 999 feedback.tsx (it also went back two screens)
  - 1001 src/components/feedback/FeatureRatingForm.tsx
  - 1003 FeatureFeedbackChip.tsx
  - 1005 src/app/profile/integrations.tsx (per-provider Set ref in run(); covers Connect, Sync and Disconnect)
- 1008 delete-account.tsx: the spinner stuck after another account signed in. Fixed with an in-render reset on a new signed-in account, plus a guard that holds the account being deleted (null means idle).

Tests added under src/__tests__: data/*SessionSwitch.test.ts and render/*DoubleTap.render.test.tsx. deleteAccountSwitch and feedbackAccountSwitch were extended.

Decisions:
- A double tap is a bug only if it writes twice or shows a second toast or sheet.
- Screens keyed by session use a true/false ref; account.tsx (not keyed) stores the session number.
- Integrations' Connect double tap was fixed locally, not with useSendOnce. Drop it if Isa disagrees.
- The delete guard compares accounts, not sessions.

Gotchas:
- phase14Regression pins delete-account: the failure branch must contain setDeleting(false) and no ACCOUNT_DELETED.
- In delete-account, undefined is a real account value (signed out), so idle is null.
- Answer every held request, or Jest waits 15 s.
- Call promise-returning press handlers without awaiting.
- Notes may change mid-round, so re-read before editing.

Needs Isa:
- useSendOnce (now about a dozen local guards).
- The macro split (client and backend derive.go together).
- What goals.source should mean.
- Typed-number parsing.
- Expo SDK 57, npm audit, es and fr text.

Spotted, not fixed:
- Notes not yet updated for rounds 1003 to 1009. Round 1008 closes the "delete screen not keyed by session" item, and 1005 closes "Connect opens two sign-in pages".
- Six notification tests sit under src/lib/notifications.
- Two separate useApi hooks (gymSchedule.ts and energy.ts).
- Support mailto double tap may open two Mail drafts (check in row 23).
- Hermes date parsing; half-down rounding; Strava and WHOOP error reason.

Next: hunt src/lib/data/energy.ts's own useApi (line 17) for a late answer after an account switch and for a stuck spinner.