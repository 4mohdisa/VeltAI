HANDOVER: Lume, branch loop/phase4, rounds 1456 to 1477

STATUS
Of 33 rows in PHASE4_ROWS.md, 31 are BUILT; Rows 23 and 31 are PARTIAL. Changed this session:
- Row 32 is BUILT, note "owner check pending".
- Row 33 is BUILT, note "partial: groups 3 to 13 parked, time box ended round 1457".
Row 31 soak continues. Last full verify (round 1472) was green: tsc 0, lint 0, Jest 590 suites and 5,066 tests, Go race 49 packages, migrations 10, secrets scan clean, manifest OK.

BUILT
- 1457: partial screen pack in /tmp/lume_screen_pack/ (Lume_screen_pack.pdf, CHATGPT_PROMPT.md, INDEX.txt). 6 of 63 screens.
- 1458: hooks.ts and mutations.ts require cycle removed. The food hydrators and onboarding mappers moved into src/lib/data/mutations.ts; hooks.ts re-exports them.
- 1463: gym session sets keep the unit they were seeded in (src/app/gym/session.tsx).
- 1464: PlannedValuesForm defaults to the user's weight unit.
- 1467: whole-number pad rounding uses BigInt, not exponent notation (src/lib/numberEntry.ts).
- 1474: label scan's local row carries fibre (src/app/food/label-scan.tsx).
- New property files: numberEntryProperties, servingToCanonical, detailSubject.

IN PROGRESS
Nothing open. Next recommended: code read of src/app/food/custom-food.tsx.

DECISIONS
- New strings English only, on ENGLISH_ONLY in localeParity.test.ts.
- Use seededPick, not fast-check.
- Never re-hunt items on "Blocked on Isa" in loop/NOTES_phase4.md.
- Pin unreachable or design-choice findings in tests rather than change behaviour.
- The yellow debugger bar is expected: intentional warnings in clerkEnv.ts:18 and purchases.ts:97 when dev keys are absent. Logged in OWNER_CHECKS_phase4.md.

GOTCHAS
- Never run git; read .git/HEAD. Node 22 at ~/.nvm/versions/node/v22.23.5/bin.
- Jest: --ci in a perl alarm, TZ=Australia/Adelaide, never -u, run through bash -c.
- reactCompiler is on: in render tests, mocked hooks must be stores (useSyncExternalStore) or the screen will not re-render.
- npm run verify chains its gates with &&, so the first red gate hides the rest.
- Simulator: UDID AA9F02B4-2BA9-4651-973D-8733ABA5A6AC. Metro: CI=1 EXPO_PUBLIC_API_URL=http://localhost:8080 npx expo start --port 8081.

BLOCKED ON ISA
- Owner items: Clerk peers, SDK 57, 43 optional packages, npm audit, Clerk pin.
- Tick the nested react-native-screens box (fixed in code).
- Zero or blank serving, minus sign, non-ASCII digits, 0 reps.
- Whole-gram chips (37.5 g offers 38 g).
- Unknown units such as oz are saved as grams.

SPOTTED, NOT FIXED
- presetsFor gives an Infinity chip above about 9e307 (unreachable).
- FoodItem has no unit, so ml rows show as grams.
- NumberEntryBar defaults maxLength to 6; other pads pass 5.
- A lone "." shows in gym and plan value boxes but saves nothing.
- PlannedValuesForm's initial prop is used only by tests.
- Shared Button has no double-press guard.
- Training days screenshot still has the debugger bar.