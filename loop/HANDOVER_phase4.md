LUME HANDOVER: loop/phase4, after round 907

Rules: work only on loop/phase4. Confirm it by reading .git/HEAD; run no git commands (the loop commits). Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest with --ci, never -u. English (en) only; never touch es or fr. Go tests use LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable with -count=1. Tests never go under src/app. In zsh, prefer a file list piped to xargs; a zsh array tripped the rm safety check.

Rows: all work was row 31 (bug hunts, rounds 892 to 907). No other PHASE4_ROWS.md row was built or marked built. Row 31 is still open. Nothing is in progress.

Last checkpoint (907): tsc 0 errors. Jest 444 suites, 4,110 tests, 0 act() warnings. Go race 49 ok.

Fixed this session:
- An account switch during a save returns true only for the account that started it. savePlan and saveFoodPreferences in src/lib/data/mutations.ts; their screens (src/app/profile/goals.tsx, preferences.tsx) toast only on true.
- Preferences is keyed on the account session, like the other screens.
- Stray comment text removed in src/app/food/meals.tsx.
- src/components/common/NumberEntryBar.tsx: refuses a minus and keys past the length limit; Done is disabled for a lone point. An empty field can still be done, because the design shows it as 0.
- src/components/food/RecipesList.tsx: the sheet ignores close while a log is sending.
- src/components/navigation/BottomSheet.tsx: a drag past the close point asks the parent to close, then always springs back, so a refused close never sticks.
- Template duration: the app sends null; the backend PATCH (backend/internal/gym/schedule.go) reads a raw value, so null clears and a missing key keeps.
- src/app/food/label-scan.tsx: an empty fibre field is left out of the save.
- All act() warnings fixed in test files only.
- Round 908: src/components/gym/ParameterForm.tsx reads a single comma as a decimal point (2,5 kg is 2.5); anything else unparseable is still dropped. Test in src/__tests__/render/parameterForm.params.render.test.tsx.

Decisions:
- No shared number parser and no shared hooks without Isa's approval.
- Strava/WHOOP page: not a bug. It is keyed on the account session and shows only B's data; screens closing on an account switch would be an app-wide decision for Isa.
- Template-exercise PATCH can't clear its optional fields, but no client calls it. Left alone.

Gotchas:
- Jest's reanimated mock re-creates shared values on every render, so animated position can't be read. Record withTiming through a jest.mock built on 'react-native-reanimated/mock'; jest.spyOn misses the module copy that Babel's interop makes.
- Fire gestures with react-native-gesture-handler/jest-utils, and use a fling (velocity over 800).

Open, not fixed:
- Empty fibre is still stored as 0 g: the fibre column is not null default 0. Needs Isa (schema change).
- The BottomSheet drag needs a device check in row 23.
- 1,234 is read as 1.234.
- Macros can be saved as 0.
- The onboarding kg/lb switch drops a comma decimal.
- NumberEntryBar's "Done" label is hard-coded English.
- Ask Lume 402 and 403 lose the question; parked until a screen state is approved.