HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt), rounds 1181 to 1195

STATUS
Row 31 is still PARTIAL. No PHASE4_ROWS.md row was newly built, and nothing is in progress. Each round has one line in the row 31 notes.

Last full checkpoint, round 1191, all green:
- tsc: 0 errors.
- Jest: 532 of 532 suites, 4662 tests, 10 snapshots.

Changed since then, with only the changed or related suites run:
- new-recipe.tsx and recipeCreate.render.test.tsx (round 1193).
- gymSessionSameDay.render.test.tsx (round 1195).

FIXES (each test was proved to fail on the old line)
- label-scan.tsx: followToday() runs before selectedFoodDate() (labelScan.coldAnchor). It also has a sending ref, the double tap guard (labelScan.doublePress).
- quick-add.tsx: sending ref (quickAdd.doublePress).
- new-recipe.tsx: sending ref (recipeCreate.render, which now has renderFilled and pressSave helpers).
- New en-only error keys, each in ENGLISH_ONLY in localeParity.test.ts:
  - notifications.saveFailed, used by NotificationSettingsList.tsx. settings.notifications is already the "Notifications" title string, so the key cannot go under it.
  - settings.privacyDetails.aiTurnOffNotSaved, used by privacy.tsx.
  - settings.accountDetails.nameNotSaved, used by account.tsx.
- Tests that pin code which was already right:
  - notificationSettings.refusedToast: one toast per refused save.
  - gymSessionSameDay: Finish pressed twice in one act, which pins checkingRef.

DECISIONS
- Double tap guard pattern: a ref is checked at the start of the handler and set in the same tap as setSaving. It is cleared on a failed save, and also when the screen stays open after a save.
- These needed no change:
  - My dishes "+": its write is synchronous.
  - custom-food.tsx: guarded by its saved ref, pinned since round 1032.
  - All selectedFoodDate() call sites: swept in round 1186, no gap.
- preferences.food.saveFailed is left only on the Food screens (preferences.tsx, mutations.ts).

WAITING ON ISA
- es and fr text for the three new keys and the older English-only keys.
- Null quiet hours as "off".
- The 0 kcal rule and the 1143 and 1144 decisions.
- formatGrams: one decimal or whole grams.
- The space before "g".
- The server limits.

NOT FIXED / NEXT
- Recommended next: check the double tap gap in feedback send (src/app/profile/feedback.tsx, FeatureRatingForm.tsx) and src/app/gym/new-template.tsx. new-template's canSave reads the saving state, not a ref.
- One ScanReviewCard act warning, likely from scanReviewKcalFormat.render.test.tsx.
- Custom goals are never saved.
- src/lib/settings/store.ts line 207 accepts malformed quiet hours (parked).
- Quiet hours are device only; the backend has none.
- Many files already fail prettier --check.

GOTCHAS
- Read the branch from .git/HEAD; never run git.
- Node 22: ~/.nvm/versions/node/v22.23.5/bin.
- Jest: --ci only, inside a perl alarm, never -u. In zsh, use ${=files}.
- The test files end in .render.test.tsx.
- The tapHost helper wraps each tap in its own act, so the screen re-renders between taps. To test a same-tap double press, call onClick or onPress twice inside one act.
- Prove each fix by restoring the old file from /tmp, then cmp.
- Fixed clock: jest.useFakeTimers({ now, doNotFake: ['setImmediate'] }), then reset useFoodStore.
- No simulator runs; that is row 23.