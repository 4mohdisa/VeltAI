HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt), rounds 1211 to 1227

STATUS
No PHASE4_ROWS.md row was newly built. Row 31 stays PARTIAL. Every round has one line in the Row 31 notes, which say "built", never "verified". Nothing is in progress.

LAST CHECKPOINT
Round 1224, all green: tsc 0 errors, Jest 534 of 534 suites and 4,705 tests, 10 snapshots. Go -race was last run in round 1221: 49 packages ok, with no backend change since. Rounds 1225 to 1227 ran only their own Jest files. The next full checkpoint is round 1230.

BUGS FIXED AND BUILT (each test failed on the old file; cmp confirmed both restores)
- Busy state after a late reply following an account switch: food/new-recipe.tsx (1217), quick-add.tsx (1218), label-scan.tsx (1220). One release step clears the busy state and the sending ref.
- src/lib/settings/store.ts, the saved notification settings reader:
  - Malformed quiet hours read as the default 22:00 to 07:00 (1222).
  - A switch that is not a boolean reads as its default (1223).
  - A quiet hours window whose start equals its end reads as the default (1225).
  - A saved null still means off.
- food/photo-capture.tsx (1227): a removed shot is retaken as its own angle. Before, removing the top shot and retaking it sent two side shots.

CLEAN ROUNDS
- 1211: the Today gym log and freeze toasts are synchronous, so they need no session check.
- 1214 and 1215: "ai-consent 403 shows Allow" is not a bug. The consent save never returns 403, and Allow resends consent.
- 1226: the promotional opt-in is read correctly.

TESTS
- quietHours.property.test.ts (25 tests).
- notificationSwitches.property.test.ts and promoOptIn.property.test.ts (new).
- Cases added to recipeCreate, quickAdd, labelScan, aiConsentScreen and photoScan render tests.

DECISIONS
- Reuse queueSession and the gymShapes helpers (withFields, isObject). No new shared helpers.
- A malformed saved value reads as its default, and the stored value is never rewritten.
- Extend an existing test when it already covers the case, rather than adding a duplicate.

GOTCHAS
- Read the branch from .git/HEAD. Never run git.
- Node 22 is at ~/.nvm/versions/node/v22.23.5/bin.
- Jest: --ci only, inside a perl alarm, never -u. Never run prettier --write.
- Go uses postgres://localhost:5432/lume_test_local?sslmode=disable.
- The NOTES file is loop/NOTES_phase4.md (its Blocked list is not to be retried).
- Prompts can misname things. Example: withQuietHours is the store's merge step; the scheduler's check is applyQuietHours in schedule.ts.
- JSON.stringify drops undefined and saves NaN as null.

NEXT
- Round 1228: read food/saved.tsx. Still unread: barcode-scan, calendar, meals.

SPOTTED, NOT FIXED
- A gesture-handler worklet console.error in recipeCreate tests.
- Many files fail prettier --check.
- Custom goals are never saved (blocked on Isa).
- Photo shots go in the order taken. That is harmless, because the backend finds the top shot wherever it is.

WAITING ON ISA
- es and fr text for the English-only keys.
- Null quiet hours as "off".
- The 0 kcal rule and the 1143 and 1144 decisions.
- formatGrams: one decimal or whole grams; the space before "g".
- The server limits.
- The source of the 403 report.