HANDOVER, loop/phase4, after round 788

ROWS
From the earlier handover, not rechecked: 36 of 39 BUILT. PARTIAL: 9 (copy), 23 (Maestro, sign in), 31 (soak; status seen this session). Owner check pending: 20, 26, 27.

IN PROGRESS
Nothing half-done.

DONE SINCE 770
- isSaved lives only in session.ts. All four feedback sends use storeInSession(readInSession(request, isSaved), ...): late replies dropped; a reply without a text id is a failed send.
- Item (a), chip retry: host rate returns Promise<boolean>; on false the chip restores its prompt stamps if both are still its own.
- Item (c): form already handled a false prompt save; tests only.

CHECKED
Last full run, round 783: tsc 0; Jest 422 suites, 3,608 tests. Go, round 780: 49 packages ok, 2 live AI tests skipped. Since then only touched and related suites, tsc, ESLint: clean; 9 tests added (7 chip, 2 form). Simulator, Maestro, device not run.

FILES
src/lib/data/session.ts; src/lib/feedback/{promptStore,throttle}.ts; src/app/profile/{feedback,leaving}.tsx; src/components/feedback/{FeatureFeedbackHost,FeatureFeedbackChip,FeatureRatingForm}.tsx; src/__tests__/{featureFeedbackHost,feedbackChip}.render.test.tsx; src/__tests__/render/{feedback,feedbackRating,leavingSendReason}.render.test.tsx.

DECISIONS
- Prompt is recorded when the chip shows, answered or not.
- Host returns false only for a failed send; a dropped reply is true.
- Release reloads storage first, keeping newer prompts and launch count.
- Rating form's error is an inline notice, not a toast.
- No leaving.render.test.tsx: leavingSendReason covers it.

GOTCHAS
Node 22; jest --ci, never -u; no git; loop files and _layout.tsx off limits. LUME_TEST_DATABASE_URL unset in shell; backend/.env names database lume, not lume_test_local. Go used lume_test_local on 127.0.0.1:5432 as the OS user, no password. zsh doesn't split $VAR; quote globs. launchOffline known bug is test.failing (earlier handover).

ISA (carried over)
Apply 20261201000002 to hosted Supabase; offline launch and _layout.tsx approval; iPhone Keychain check; rotate Gemini key; deploy backend discard change; DECISIONS.md reviews.

NOT FIXED
- Malformed reply to a saved send allows a duplicate.
- Chip send failing before its prompt save lands stays throttled (tiny window).
- Unstored prompt: form throttle ends on unmount.
- Carried over: mounted screens keep old account data; Brain card ignores isError; Today card hides energy failure; unknown feedback category has blank title; getAnomalies hides failures; gymShapes.ts rename; recent week failing uses older week's last day (decided); more in NOTES_phase4.md.
- PHASE4_ROWS.md has no notes for rounds 774 to 785 fixes.

NEXT
Bug hunt rounds, starting with mounted screens keeping old account data. Clean count was 0 of 10.