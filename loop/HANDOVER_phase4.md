HANDOVER: Lume, branch loop/phase4, rounds 1434 to 1455

STATUS
No PHASE4_ROWS.md status changed. Of 33 rows, 30 are BUILT; Row 23 is PARTIAL, Row 31 is PARTIAL (clean rounds 0 of 10) and Row 33 is DIFFERENT. Checkpoint 1445: tsc 0; Jest 587 suites, 5,052 tests, 10 snapshots. ESLint and Go -race were not run.

BUILT
- 1434: src/lib/numberEntry.ts (keptEntry, entryNumber), moved out unchanged; gymSetEntry.property.test.ts.
- 1436: a freeze sets lastGymDate to the server's day (gymStore.ts applyFreeze; freezeLastGymDate.test.ts).
- 1439: the gym session weight box and pad name the unit the set is saved in (session.tsx unitFor; new en-only key gymSession.padWeightUnit; sessionWeightUnit.render.test.tsx).
- 1442: gymSessionWeightUnit.render.test.tsx (last-log units), clean.
- 1443 and 1444: useCreateOnce matches every name a draft was sent with, so a rename after a timeout no longer saves a duplicate (newTemplate/newRecipeRetryAfterTimeout.render.test.tsx).
- 1453: launch crash fixed. A nested react-native-screens 4.30.1 was removed from package-lock.json and node_modules, leaving 4.26.2 (the SDK pins ~4.26.0). The pods were updated (ios/ is git ignored). LAUNCH_ERRORS.md item 25.

IN PROGRESS
Row 33 screen pack. The plan is SCREEN_PACK_PLAN.md: 63 screens in 13 groups. Group 1 was captured in round 1455 into /tmp/lume_screen_pack/ (g1_1 to g1_3, INDEX.txt). Group 2 (Onboarding) is next.

DECISIONS
- New strings are English only and go on ENGLISH_ONLY in localeParity.test.ts.
- No fast-check; use src/__tests__/helpers/seededPick.ts.
- Move code into a pure module only when the round allows it (1441 was refused).
- The screen pack stays in /tmp only. Reach screens with `xcrun simctl openurl lume://<route>`.

BLOCKED ON ISA
- A rename after a timeout: keep the first name or update it?
- es and fr text for gymSession.padWeightUnit and the labelScan strings.
- Refuse 0 reps? Non-ASCII digits are dropped without warning.
- 43 optional platform packages are missing from package-lock.json.
- Earlier items: Idempotency-Key, server search clamp, backend deploy.

GOTCHAS
- Never run git; read .git/HEAD. Node 22: ~/.nvm/versions/node/v22.23.5/bin.
- Jest: --ci in a perl alarm, TZ=Australia/Adelaide, never -u. zsh does not split $VARS; use bash -c.
- Simulator: iPhone 17 Pro, iOS 26.5, UDID AA9F02B4-2BA9-4651-973D-8733ABA5A6AC. Metro: `CI=1 EXPO_PUBLIC_API_URL=http://localhost:8080 npx expo start --port 8081`. There is no root .env. The backend is already running on :8080 from backend/.
- Expo rewrites expo-env.d.ts when Metro starts (git ignored). Never use pgrep -fl on node.

SPOTTED, NOT FIXED
- A require cycle between hooks.ts and mutations.ts causes the "Open debugger to view warnings" bar in every capture.
- Every launch shows "Your session ended" (local dev auth gets a 401).
- gymSession.padWeight is unused. api.gym.addExerciseToTemplate has no caller.
- The parser property files overlap. round1 is copied in three places.
- loop/NOTES_phase4.md gives the wrong row statuses.
- /tmp/lume_screen_pack/launch.png is not listed in INDEX.txt.