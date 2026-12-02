LUME HANDOVER: loop/phase4, after round 890

Rules: work only on loop/phase4. Confirm the branch by reading .git/HEAD; run no git commands (the loop commits). Use Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Run Jest with --ci, never -u. English only (en). Go tests use LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable.

Rows: all work this session was row 31 (bug hunts and fixes, rounds 873 to 890). No other PHASE4_ROWS.md row was built or marked built. Row 31 is still open. Nothing is in progress.

Fixed this session:
- 873: SavedMealsList toast clears when the list is left (same pattern as RecipesList).
- 877, 879: decimal comma read as a point in goals.tsx, NumberEntryBar (decimal mode), custom-food.tsx, label-scan.tsx and measurements.tsx (toKg). Empty or non-numeric goals input saves nothing.
- 880: property test numberEntryBarProperties.render.test.tsx.
- 882: Ask Lume double send: a sending ref in src/app/ai-query.tsx.
- 883: one consent yes sent setConsent twice. Fix in src/lib/ai/consent.ts record().
- 884: a failed self-heal re-send now retries on the next check (consent.ts hasAiConsent).
- 886, 887: double log fixed in RecipesList (sending ref) and SavedMealsList (per-meal set, because two meals may log at once).
- 889: src/lib/api.ts requestInner no longer sends a request whose account changed during the token wait. It throws Error('the account changed'), which is transient, so the queue keeps the write for its own account. Requests started with no account (launch) still go.

Last checkpoint (890): tsc 0 errors, Jest 441 suites and 4,083 tests, 18 act() warnings, Go race 49 ok.

Decisions:
- No shared number parser and no new shared helpers without Isa's approval. As a result, the comma fix is copied in 4 places.
- Fixes stay in the shared root (consent.ts, api.ts, NumberEntryBar), not in each caller.
- 888: "My Meals closes recipes early" was not confirmed. The log still saves and its toast still shows.

Open, not fixed:
- Ask Lume 402: after the paywall it shows "no answer, try another way" and the question is lost. 403 clears the question. Both need a new screen state.
- Goals plan save after an account switch shows the wrong account (next hunt target).
- Strava/WHOOP page stays open on an account switch.
- 18 act() warnings, 12 from AppStateProvider in featureFeedbackHost and clerkBridgePushToken tests.
- Typed numbers:
  - ParameterForm drops comma values.
  - Label scan saves an empty fibre field as 0 g.
  - The onboarding kg/lb switch drops a comma decimal.
  - Clearing a template's duration while editing keeps the old value.
  - 1,234 is read as 1.234.
  - Macros can be saved as 0.
- NumberEntryBar silently drops a minus sign, cuts input over 6 characters, and reads a lone point as 0.
- The servings sheet can be closed by tapping the scrim during a log.
- src/app/food/meals.tsx:26 has a literal "\n  //" inside a comment.