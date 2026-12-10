HANDOVER: loop/phase4, rounds 512 to 531

ROWS
- BUILT: 20 (live label scan passed on gemini-3.5-flash-lite), 36, 39, 41 (owner items pending), 42.
- Row 31 soak is the work in progress: reading onboarding screens one per round. Read so far: preview, done, dietary, goal, activity, training-days, cuisine, measurements, body-type, targets. Next: paywall.tsx.

BUILT THIS SESSION
- src/__tests__/brandAssets.test.ts: every file in assets/brand must be recorded in BRAND_ASSETS.md with its SHA-256.
- backend/tests/ai_live/live_test.go: TestLiveGeminiLabelScan, fixture in testdata/nutrition_label.png.
- backend/internal/config/config.go: default scan model is now gemini-3.5-flash-lite.
- src/app/onboarding/done.tsx: haptic and hand-off no longer rerun when Reduce Motion resolves.
- src/lib/onboarding/resume.ts and src/app/index.tsx: resumeTarget takes signedIn, never returns /onboarding/done, and returns the paywall only when signed in.
- src/app/onboarding/_layout.tsx: swipe back disabled on Done.
- src/app/onboarding/measurements.tsx: a decimal cm height no longer changes on a switch to ft/in.
- src/app/onboarding/targets.tsx: Save with the target unchanged no longer stores a custom target.
- OWNER_CHECKS_phase4.md: lines added for Row 41 (Apple Health glyph), one live photo scan, and training days stored only on the device.

LAST CHECKS
- Full Jest at round 521: 746 suites, 6,144 tests. tsc 0 errors at round 531. Go race ran only for the packages changed in the Row 20 round.

DECISIONS
- Done is refused as a resume step when signed in too; Isa to confirm.
- Scan default changed on Isa's 30 Nov approval, after the live call passed.
- Parked items were left alone: the Continue and card repeat push, the cuisine cap, and the sex gate.

GOTCHAS
- Jest: put --selectProjects render before --ci; with --ci first the whole render project runs.
- The pattern 'src/__tests__/render/measurements' misses the onboardingMeasurements files.
- Node 22 is at ~/.nvm/versions/node/v22.23.5/bin; the default shell is Node 24.
- go test does not load backend/.env.
- The automatic "tests not run" flag fires on clean hunts with no file change.

NOT FIXED
- One live photo scan on the new default; Gemini prices in the harness unconfirmed.
- Whole-pound weights read back 0.1 lb off (kg stored to one decimal).
- Training days never reach the server.
- Heavy user on a low target: protein and fat exceed calories, carbs show 0 g.
- Targets shows figures when sex, activity or goal is missing; no way back to the recommendation once adjusted.
- Goal, activity and body-type carry three copies of the pick timer; wholeNumber is copied in two screens.
- WHOOP card keeps its drawn glyph after the official file lands; Today card and Training show Strava sessions with no attribution.
- The other four Targets test files were not run after the round 531 fix.

NEXT
Run the four other Targets render tests, then hunt src/app/onboarding/paywall.tsx.