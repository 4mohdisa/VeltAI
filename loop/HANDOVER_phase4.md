HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt), rounds 1086 to 1103

STATUS
Row 31 is still PARTIAL. No PHASE4_ROWS.md row was built this session, and nothing is in progress. Last full run (round 1098): tsc 0 errors, Jest 504 of 505 suites. The one failure, phase14Regression.test.ts, was fixed in round 1099. The full suite has not been run since rounds 1100 and 1103, but the targeted files pass.

FIXES THIS SESSION (each has a render test that fails without it)
- onboarding/measurements.tsx: age, feet and inches now use a screen-local wholeNumber helper (ASCII digits, safe integer). Unreadable feet or inches give no height draft. Blank feet or inches still count as 0. Tests: ageBounds, heightBounds, heightUnreadableInches, measurements.
- profile/goals.tsx: calories, macro grams, macro percent and fibre use wholeNumber; bad input saves nothing. Out-of-band calories show the onboarding.targets.caloriesRange message through FieldShell and keep the typed text. num was deleted. Tests: goalsCaloriesBounds, goalsCalorieFloor, macroGramsBounds, macroPercentBounds, goalsFibreBounds.
- onboarding/targets.tsx: the calorie draft uses wholeNumber, and bad input resets the box. Test: onboardingTargetsCalories. phase14Regression.test.ts was updated to match.
- src/lib/config/support.ts: SUPPORT_EMAIL, used by profile/support.tsx and supportStrings. Test: supportEmail.

DECISIONS (in DECISIONS.md, at the end of the file)
- Goals and onboarding number fields take whole numbers only. No new maximum was added.
- Goals calories above 10,000 are now refused, not lowered.
- Switching back to cm after an unreadable ft/in height keeps the last good cm height.
- An existing assertion was changed: fibre "12,6" no longer saves 13.
- wholeNumber stays screen-local, copied in three screens. A shared helper needs Isa's OK.

WAITING ON ISA
- phase14Regression.test.ts:154 is now redundant with line 155; deleting it needs her OK.
- No maximum exists for macro grams or fibre.
- The Goals range message always says kcal, even for kJ users; a fix needs a new string.
- Goals refuses decimal or junk input with no message.
- web/lib/site.ts keeps its own copy of the support address.

GOTCHAS
- Render tests live in src/__tests__/render/, not next to the screens.
- Source-text tests such as phase14Regression break silently when code is reworded. Grep src/__tests__ for the file name before changing a screen.
- router.push is not cleared in measurements.render.test.tsx; clear it before checking navigation.
- productName.test.ts fails on any partial "lumo" text, comments included.
- Read the branch from .git/HEAD; never run git.
- Use Node 22 at ~/.nvm/versions/node/v22.23.5/bin.
- Jest: always --ci, never -u. Wrap runs in perl alarm.

NEXT
Run the full Jest suite to confirm everything is green after rounds 1100 and 1103.