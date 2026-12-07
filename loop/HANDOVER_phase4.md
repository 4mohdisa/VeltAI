HANDOVER: Lume Phase 4, branch loop/phase4

Rules: never switch, push, merge or commit (the loop script commits). Never edit loop/NOTES_phase4.md. Use Node 22 (nvm use 22), TZ=Australia/Adelaide, jest --ci, and keep LUME_TEST_LIVE_AI unset. No simulator or Maestro except in row 23. End each round with DONE, CHECKED, BLOCKED, NEXT.

BUILT ROWS
- 42: deriveTargets.ts returns null and derive.go returns ErrMissingMeasurements when age, height or weight is blank. The Goals screen shows "Add your measurements". savePlan refuses blanks.
- 34: Goals declutter. All segmented controls are compact. The labels are Recommended and Custom, and no targets string mentions AI.
- 35: src/lib/legal.ts holds LEGAL_URLS and useOpenLegalPage (in-app browser). /legal/privacy and /legal/terms only redirect, and LegalScreen.tsx was deleted.
- 36: Clay images are on the goal, activity, training-days and cuisine screens (assets/onboarding/<key>@2x and @3x, 766 KB). OptionCard has an image prop. onboardingAssets.test.ts caps the folder at 1.5 MB.

PARTIAL OR PARKED
- 40 (PARTIAL): the streak flame is done everywhere. FlameGlyph.tsx is used in StreakFlame.tsx and passed to CardHeaderRow through its new glyph prop. Left: (1) emoji and text glyph icons, (3) the freeze snowflake.
- 41 (DIFFERENT, parked): there are no official brand files; the owner check is in OWNER_CHECKS_phase4.md.

Nothing is in progress. Recommended next: row 40 item (3), the freeze snowflake.

KEY DECISIONS
- Measurements Continue stays enabled and explains what's missing inline. This follows the 2026-08-08 decision; an owner check is open.
- Images are loaded with require() on the base name. package.json has a render-project moduleNameMapper so Jest resolves <key>.png to <key>@2x.png.
- Because jest-expo turns every image into the number 1, the screen tests mock each asset to its own name.
- The cuisine tiles keep their own two-column grid, not OptionCard, so the layout is unchanged.

GOTCHAS AND UNFIXED
- The emoji field in src/components/onboarding/cuisines.ts is unused, including the flag the row asks to remove. Settings does not use it, despite earlier prompts saying so. It is waiting on Isa.
- Image trimming is parked because there is no trim tool.
- The legal.privacy and legal.terms locale strings are unused in en, es and fr.
- lume.fit is not live, so the legal links point to pages that don't exist yet (owner check open).
- The no-streak empty state on src/app/gym/streak.tsx still uses the SF Symbol flame.
- Activity labels and goals.plan are English-only in es and fr. "Very active" sits right at the segment label limit.
- On device, Metro's @2x and @3x pick, FlameGlyph's look and the taller image cards are unverified (row 23).
- Last full gate, before rows 36 (close), 40 and 41: tsc had 0 errors; Jest had 642 suites and 5,474 tests, all passing.