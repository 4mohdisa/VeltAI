HANDOVER, loop/phase4, after the leaving Send button fix

ROWS
From PHASE4_ROWS.md and the earlier handover, statuses not rechecked: 36 of 39 BUILT. PARTIAL: 9 (copy), 23 (Maestro, sign in), 31 (soak). Owner check pending: 20, 26, 27.

IN PROGRESS
None half-done. Row 31 item 5 guards built for gym, energyRange, energy, aiBrain, leaving, feedback, rating prompt. Part 2 (energyRange) was assigned again in 764 though done in 751; don't redo.

DONE SINCE 749
- Late answers (sign-out, account switch) and wrong shapes count as failed reads.
- Late feedback, rating and leaving replies dropped. Rating prompt and leaving also reject replies without a text id.
- Dropped leaving reply returns Send to ready (no row 31 line).

CHECKED
Last full run, round 762: tsc 0; Jest 422 suites, 3,532 tests. Since then only touched tests, tsc, ESLint: clean. Go, simulator, device not run. Full checkpoint planned for 770.

FILES
src/lib/data/{session,gymShapes,aiShapes,energyRange,energy,aiBrain,gymSchedule}.ts; src/lib/api.ts (getMorningBrief); src/app/profile/{leaving,feedback}.tsx; src/components/feedback/{FeatureFeedbackHost,FeatureRatingForm}.tsx; loop/NOTES_phase4.md (do not edit).

DECISIONS
- readInSession for reads (useApi already uses it; pass a shape); storeInSession for sends.
- energyRange: one failed week still shows the other; failed plus empty is an error; whole pair guarded.
- Malformed morning brief throws in api.ts; mapping hid it as empty.
- Consent read guarded so one account's consent never fetches another's brief.
- Rating form's device-storage read unguarded: guarding could leave it disabled.

GOTCHAS
Node 22; jest --ci, never -u; no git; _layout.tsx off limits. launchOffline known bug is test.failing. Complete fixtures to server shape. LUME_TEST_DATABASE_URL unset in shell when last checked; Go needs it. Row 31 and my reports say 767 for the reason send; a later task says 768.

ISA
Apply 20261201000002 to hosted Supabase; offline launch and _layout.tsx approval; iPhone Keychain check; rotate Gemini key; deploy backend discard change; DECISIONS.md reviews.

NOT FIXED
- Help and feedback sends lack shape checks; isSaved duplicated (leaving, FeatureFeedbackHost).
- Brain card ignores isError; Today card hides energy failure.
- Mounted screens keep old account data.
- Recent week failing: older week's last day acts as latest (decided).
- Unknown feedback category has blank title.
- getAnomalies hides failures.
- gymShapes.ts needs rename.
- Earlier items: NOTES_phase4.md.

NEXT
Share isSaved and shape-check feedback sends; bug hunt rounds. Last round found a bug, so clean count is 0 of 10.