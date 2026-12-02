LUME HANDOVER: loop/phase4, after round 924 (checkpoint)

Rules: work only on loop/phase4. Confirm it by reading .git/HEAD; run no git commands (the loop commits). Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest with --ci, never -u. English (en) only; never touch es or fr. Tests never go under src/app. In zsh, pipe file lists to xargs. With git not allowed, check for changed files with find -newer against a marker file in /tmp.

Rows: no row was marked built. Row 31 (bug hunt) is still open; rounds 908 to 921 were row 31. Row 32 (launch errors, marked first priority by Isa) is in progress: step 1, the capture, is done in LAUNCH_ERRORS.md (24 open items in 3 groups). Nothing is half-built.

Last checkpoint (924): tsc 0 errors. Jest 451 suites, 4,131 tests, 0 failed, 0 act() warnings. Go race (914): 49 packages ok, TestPG ran and none skipped. Lint clean with the import rules on. iOS export and Metro bundle clean.

Built this session:
- Comma decimals:
  - src/components/gym/ParameterForm.tsx.
  - Onboarding weight unit switch and height in cm (src/app/onboarding/measurements.tsx, private parseDecimal).
  - Custom food calories (src/app/food/custom-food.tsx).
- Label scan (src/app/food/label-scan.tsx): a private amount() refuses a minus or a lone point; fields capped at 6 characters.
- Per-entry limits, using src/lib/food/entryLimits.ts, which mirrors backend/internal/food/handlers.go:
  - label scan
  - scan confirm (scanOverEntryLimit in src/lib/data/scan.ts, called from Save all in src/app/(tabs)/food.tsx)
  - recipe log (recipeLogOverEntryLimit in src/lib/data/mutations.ts, called from src/components/food/RecipesList.tsx)
  - quick add
  - custom food
  All of them reuse labelScan.amountTooLarge (en only; listed in src/__tests__/localeParity.test.ts as English only).
- featureUse.test.ts act() flag.

Decisions:
- No shared number parser and no shared hooks without Isa's approval.
- Scan confirm refuses the whole batch if any item is over the limit.
- Recipe log checks the recipe's whole total, because the list has no ingredients.

Gotchas:
- An `expo start --port 8081` process (PID 71538) is left running from before; it is not ours. Use another port.
- `index.bundle` returns 404 because the entry is `expo-router/entry`.
- The food store seeds saved foods, so assert the list is unchanged, not empty.
- NumberEntryBar needs a SafeAreaProvider in tests.

Next: row 32 step 2, Group 1:
- Remove `newArchEnabled` from app.json, or align app.config.js.
- Add expo-constants as a direct dependency.
- Align the 11 patch versions with `npx expo install --check`.
- Set @types/jest to 29.5.14.

Needs Isa:
- Expo SDK 57, for the Hermes memory regression.
- The Clerk peer dependencies (expo-auth-session, react-dom).
- Server-side limits for saved foods and recipe log.
- Blank label scan macros saved as 0.
- 1,234 read as 1.234.
- Empty fibre stored as 0 g.

Open, not fixed:
- The food detail item editor and the saved meals log have no limit check.
- The custom food fields have no length limit.
- "70abc" is read as 70 in onboarding.
- A pasted "-5" label scan macro becomes 0 without telling the user.
- NumberEntryBar's "Done" label is hard-coded English.
- The BottomSheet drag needs a device check (row 23).
- Ask Lume 402 and 403 lose the question (parked).