HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt), rounds 1380 to 1394

STATUS
No PHASE4_ROWS.md row was newly built. Every row is still BUILT, none EXACT; Row 31 stays PARTIAL. Nothing is in progress.
Last gates (1394): tsc 0; Jest 571 suites, 4,928 tests, 10 snapshots, all passing. Checkpoint 1390 is logged in loop/CHECKPOINT_phase4.md: Go -race 50 packages ok, ESLint 0.

BUILT
- 1381: offline schedule saves are queued. saveScheduleDay in src/lib/data/mutations.ts is keyed per account and day, and the older queued save is dropped first. runOrQueue in src/lib/offline/queue.ts now sends through a registered onReplay sender on the first try as well.
- 1384: saved-food edit persists. New PUT /api/food/saved/{id} (backend/internal/food handlers.go, pg.go UpdateSaved). editSavedFood is async and queued; detail.tsx awaits it.
- 1385 and 1386: a refused saved-food delete restores the dish with an error toast. A queued delete refused at flush re-reads saved foods.
- 1387: the schedule rollback no longer undoes a newer choice (latestChoice ref in src/app/gym/schedule.tsx).
- 1388: log-session.tsx stores gymSession.exerciseFallback instead of 'Exercise'.
- 1390: PUT route added to backend/tests/authz_routes_test.go.
- 1391: Go saved-food create and update call ValidateItemValues (inside decodeSaved).
- New tests: scheduleOffline, savedFoodEditPersists, savedFoodDelete, customFoodBounds, gymLogFallbackName, units.property (all under src/__tests__ or src/__tests__/render), plus Go TestSavedBounds and TestSavedUpdate.

DECISIONS
- Non-POST writes queue through onReplay senders, not a second queue.
- The queued-toast text reuses labelScan.savedOffline; a shared key would need es and fr.
- Refusal messages reuse preferences.food.saveFailed.
- onEditedLanded skips the saved-foods path, so a log PATCH is never sent with a dish's id.
- No new strings were added.

BLOCKED ON ISA
- Deploy the backend (PUT route and the saved-food bounds).
- Hosted migrations 20261205000001 and 20261205000002: run the check query in OWNER_CHECKS_phase4.md section 6 first.
- Question 14 (schedule queueing).
- Item 7 (saved-food Idempotency-Key).
- The older items listed in loop/NOTES_phase4.md.

SPOTTED, NOT FIXED
- sendSavedDelete and sendDelete are near copies (recommended next).
- createTemplate has no idempotency key.
- Saved-food serving_size has no server bound.
- loop/NOTES_phase4.md is stale: it still lists the saved-food edit, bounds, the 'Exercise' fallback and LB_TO_KG as open. LB_TO_KG is proven harmless up to 1,500 lb.

GOTCHAS
- Never run git; read .git/HEAD.
- Node 22: ~/.nvm/versions/node/v22.23.5/bin.
- Jest: --ci inside a perl alarm, TZ=Australia/Adelaide, never -u, never prettier --write.
- zsh: ${=VAR} for file lists.
- Go: LUME_TEST_DATABASE_URL='postgres://localhost:5432/lume_test_local?sslmode=disable', -race -count=1.
- A new backend route must be added to tests/authz_routes_test.go.
- jest.mock factories can only reference variables named mock*.
- Do not spread actual.api inside a jest.mock of @/lib/api (it is undefined there).
- Prove each test by removing the fix, then restore and checksum.

NEXT
Merge sendSavedDelete and sendDelete into one delete helper that treats 404 as already deleted (refactor, not counted toward Row 31).