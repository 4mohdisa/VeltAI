HANDOVER, loop/phase4, 30 Nov 2026 (after round 579 and the log sheet fix)

ROWS
Built this session: 26.
BUILT: 1-5, 2.2, 2b-2d, 6, 7, 8, 10-12b, 13, 14, 14a, 14b, 15-19, 21, 22, 24, 25, 26, 29. PARTIAL: 6b, 9, 20, 27, 31. DIFFERENT: 23, 28, 30 (28 and 30 are started). Earlier rows are from the last handover, not rechecked.

DONE
26: six seed_sub_ users; npm run db:reset.
27: watcher (self-test passes) and flow written; flow never run, no 2 hour run.
28: Summary snapshots only, 560 KB.
30: CONFIG, DEPLOY, README, TESTFLIGHT, ENV_SHEET, FIRST_RUN_CHECKLIST (scheme only), web/app/page.tsx.
31: Summary, Gym tab and log sheet no longer offer a log on a failed read.

CHECKS
Round 574: tsc 0; full Jest 361 suites, 2,376 tests. Since the Gym fixes: tsc 0, related gym tests only (14 suites, 96). Full Jest and full Go not run since.

IN PROGRESS
Nothing half done. Next: /gym/session, opened directly by TodayCard, saves without checking today.

FILES
backend/tools/seed; backend/internal/localdb; backend/tests/seed; scripts/soak-watch.mjs; .maestro/row27_soak.yaml; src/app/(tabs)/{index,gym}.tsx; src/app/gym/log-session.tsx; src/__tests__/render/{helpers,summaryVisual.render.test,gymLogSheetGuard.render.test}.tsx; OWNER_CHECKS_phase4.md.

DECISIONS
Sheet uses skeleton or notice, because tiles and the redirect also lead to saves.
Summary reuses gym.loadFailed: hydrationErrorScreens needs es and fr.
Prices: set in App Store Connect; StoreKit's are test values.
Dark snapshot equals light: app is light only.

GOTCHAS
nvm use 22. Never jest -u; --ci writes no new snapshots. No Prettier in the repo. No git.
lume_test_local has no schema_migrations table.

BLOCKED ON ISA
Maestro and sign in (emailed code; E2E_PASSWORD unused); notification settings storage; recording consent withdrawal; two sessions a day (backend accepts); web legal.ts and faq.ts still promise a free tier; prices; hosting renames; Gemini scan model 404 (last handover).

NOT FIXED
gymLoggedToday stale after midnight; gym/session.tsx:655 replace may stack tabs (untested); Summary hides the gym card when only food fails; intermittent Jest worker force exit; "Profile and settings" hardcoded; LUMO_ names in FIRST_RUN_CHECKLIST and DEPLOYMENT_SECURITY; DEPLOY.md never creates /etc/lume; reset guard accepts any localhost port; seed users cannot sign in; NOTES_phase4.md listed row 27 BUILT (not rechecked). Last handover's queue and sync faults still stand.