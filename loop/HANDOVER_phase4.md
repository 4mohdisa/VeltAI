HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt), rounds 1143 to 1160

STATUS
Row 31 is still in soak. No PHASE4_ROWS.md row was newly built, and nothing is in progress.

Last full gate (round 1149), all green:
- tsc: 0 errors.
- Jest: 518 of 518 suites, 4625 of 4625 tests, 10 snapshots.
- Go -race: 49 packages ok. TestPG: 101 run, 0 skipped. The only skips are TestLiveGeminiPhotoScan and TestLiveAnthropicInsights.

Tests were added after round 1149, so the full suite has not been re-run since.

FIXES (each has a test)
- src/app/food/quick-add.tsx: a 0 kcal entry is blocked (pill disabled, save refused). Test: quickAdd.limits.render.test.tsx.
- src/app/food/saved.tsx:
  - + Add checks the per-entry size limit.
  - Uses the shared SLOTS from src/lib/data/mappers.ts.
  - Grams and protein go through formatDecimal(…, 1).
  - The item is built once by foodItemFromSaved (new, in mappers.ts), for the size check, + Add and the detail sheet.
- src/components/food/scan/ScanReviewCard.tsx: kcal uses formatNumber. All gram figures use formatDecimal(…, 1). The slider unit comes from t('food.gramsUnit').
- src/app/food/label-scan.tsx: the kcal total uses formatNumber, servings use formatDecimal(…, 1), macro totals use formatNumber.
- New tests:
  - render/: savedDishAddOverLimit, scanReviewKcalFormat, labelScanTotalKcalFormat, labelScanMacroFormat.
  - src/__tests__/: ScanReviewCardGrams, savedFoodsSlotAndFormat.
  - New cases in render/foodSaved.

DECISIONS (in DECISIONS.md, Isa to confirm)
- 1143: no 0 kcal Quick add rows.
- 1144: My dishes + Add is held to the size limit, because the server saves dishes without it.
- 1151: gram figures show one decimal, so whole grams read "200.0 g". The scanCards.strings assertions changed to match.
- 1152: the ½×/1×/2× buttons already clamp, so there was nothing to fix.

WAITING ON ISA
- The 0 kcal rule.
- The gram format (item 10): one decimal vs whole grams. formatGrams still shows whole grams, so the same weight reads differently on different screens.
- The space before "g" in the English macro text (labelScan.totalMacros, savedRowDetail).
- The 1143 and 1144 decisions.
- The server limits for saved foods, saved meals and recipe logs.
- es and fr text for the English-only keys.

NOT FIXED
- Quick add, label scan, SavedMealsList and RecipesList read selectedFoodDate() without followToday(). This is safe only because _layout.tsx and the tabs keep the day current.
- The Add menu (src/app/food/add.tsx) builds ?slot= unencoded.
- On barcode scan, "Try again" after a failed lookup needs a re-scan.
- RecipesList.tsx: kcal has no thousands separator.
- The quiet-hours steppers do not wrap past midnight.
- Custom goals are never saved.

GOTCHAS
- Read the branch from .git/HEAD; never run git.
- Node 22: ~/.nvm/versions/node/v22.23.5/bin.
- Jest: --ci only, inside a perl alarm, never -u. In zsh, use ${=files}.
- Prove each fix by restoring the old lines briefly.
- To spy on an @/lib/data export, spy on jest.requireMock('@/lib/data'). Spying on import * gives Babel's copy.
- food.gramsUnit is "g" in every locale, so to test that a string is read from a key, override it with i18n.addResource.
- Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable.

NEXT
Add a Quick add test for the slot from the link: ?slot=Dinner should log Dinner, and ?slot=Brunch should fall back to the meal for the time of day.