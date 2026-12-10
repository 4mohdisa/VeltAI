HANDOVER: loop/phase4, rounds 563 to 582

ROWS
- Row 31 soak: reached 10 of 10 clean rounds (last file read: src/app/food/meals.tsx). Round 566 checkpoint green. Sign-off is for Isa or the manager; PHASE4_ROWS.md not edited for it.
- Rows 36, 39, 42: re-audited after Isa's 8 Dec reopen, all BUILT. Each item has a test proven to fail when its code is broken. Audits are in loop/ROW_AUDIT_phase4.md.
- Row 41: PARTIAL. Strava is complete (Compatible with logo, Connect with Strava button, Powered by Strava logo). Open: WHOOP and Apple Health official files, waiting on Isa's owner checks.
- Nothing is in progress.

BUILT THIS SESSION
- Strava card uses the official button: src/app/profile/integrations.tsx, assets/brand/strava/btn_strava_connect_with_orange.svg.
- Gym history shows the official Powered by Strava logo: src/app/gym/history.tsx, assets/brand/strava/api_logo_pwrdBy_strava_horiz_orange.svg.
- Apple Health card shows the neutral link icon, not a heart (integrations.tsx).
- Account switch fix: src/app/food/label-scan.tsx and src/app/food/custom-food.tsx start afresh when the session changes.
- New tests: bodyProgressNoDrawing.test.ts, onboardingClayGraphics, gymHistoryStravaLogo, labelScanAccountSwitch, customFoodAccountSwitch (the last four in src/__tests__/render/).

LAST CHECKS
- Round 570: tsc 0 errors; Jest 748 suites, 6,178 tests, all passing. No full run since; later rounds ran only affected files, all green.

DECISIONS
- Account switch uses the inline pattern from history.tsx: a wrapper keyed on useSyncExternalStore(subscribe, queueSession). There is no shared helper.
- One test in labelScan.render.test.tsx asserted the old behaviour (Save freed for the next account); it was replaced.
- Strava gives no minimum logo size, so the Powered by logo is 16 pt high, in proportion.
- Row 41 stays PARTIAL because the WHOOP and Apple deliverables are missing, not just unverified.
- Every file under assets/brand must be recorded in BRAND_ASSETS.md with its SHA-256 (brandAssets.test.ts enforces it).

GOTCHAS
- Node 22 at ~/.nvm/versions/node/v22.23.5/bin, TZ=Australia/Adelaide; --selectProjects before --ci.
- zsh does not split a string of paths: use an array for multiple test files.
- Never toEqual on render nodes: a failure prints the whole tree and can crash Node. Compare counts or strings.
- allText is the whole tree as JSON, props included.
- Git: read-only only. The manager owns loop/NOTES_phase4.md and loop/DECISIONS_LOG.md.

NOT FIXED
- Heart glyph remains on the Apple Health toggle row in Settings (src/app/profile/index.tsx:191).
- OWNER_CHECKS_phase4.md line 270 still asks whether the heart glyph on the card stays.
- Other typed forms may lack the account switch reset; src/app/food/new-recipe.tsx is unchecked.
- The Strava connect button shows no spinner while busy; neither Strava asset has been seen on a device.
- Signing out and back in mid-form also clears label scan and custom food.

NEXT
Replace the heart glyph in src/app/profile/index.tsx:191, then check new-recipe.tsx for the account switch gap. Run a full checkpoint first.