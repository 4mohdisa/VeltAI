HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt), rounds 1163 to 1180

STATUS
Row 31 is still PARTIAL (soak). No PHASE4_ROWS.md row was newly built, and nothing is in progress.

Last full checkpoint, round 1175, all green:
- tsc: 0 errors.
- Jest: 526 of 526 suites, 4649 of 4649 tests, 10 snapshots.

Two test files were added after that checkpoint (savedMealsList.coldAnchor and recipesList.coldAnchor), so the full suite has not been re-run since.

FIXES (each has a test that failed on the old line)
- src/components/domain/NotificationSettingsList.tsx:
  - Overlapping saves are no longer undone. Only the last running save decides. Test: notifications.twoStoredWrites.
  - Quiet hours wrap past midnight. Test: notificationSettings.quietWrap.
  - A null quiet hours row is editable, starting from the default window. Test: in notificationSettings.render.
- src/components/forms/Stepper.tsx: new wrap option, with one stepBy function for the buttons and VoiceOver. Only the quiet hours steppers use it.
- src/lib/notifications/types.ts: DEFAULT_NOTIFICATION_SETTINGS is declared with "satisfies", so its quietHours is never null.
- src/components/food/RecipesList.tsx: kcal goes through formatNumber (recipesList.kcalFormat), and the log follows today (recipesList.coldAnchor).
- src/app/food/add.tsx: ?slot= is encoded with encodeURIComponent (addMenuSlotEncoding).
- src/app/food/quick-add.tsx: followToday() runs before selectedFoodDate() (quickAdd.coldAnchor).
- src/components/food/SavedMealsList.tsx: the same (savedMealsList.coldAnchor).
- Test only, no app change needed: quickAdd.slotFromLink.
- The row 31 notes in PHASE4_ROWS.md have entries for rounds 1171, 1172 and 1173.

DECISIONS
- followToday() moves the day only when today was showing, so a past day the user chose stays chosen.
- Barcode "Try again" already re-arms the scanner, so it was not a bug and nothing changed.
- Shape checks on a saved quiet hours value are parked.

WAITING ON ISA
- Should null quiet hours mean "off"? There is no off switch.
- The 0 kcal rule and the 1143 and 1144 decisions.
- One decimal vs whole grams (formatGrams).
- The space before "g" in the English macro text.
- The server limits for saved foods, saved meals and recipe logs.
- es and fr text for the English-only keys.

NOT FIXED
- src/app/food/label-scan.tsx line 167 reads selectedFoodDate() without followToday(). This is the last cold anchor gap, and the recommended next task.
- Custom goals are never saved.
- src/lib/settings/store.ts line 207 accepts a malformed saved quiet hours value (parked).
- Quiet hours are device only (Keychain key lume.notificationSettings). The backend has none.

GOTCHAS
- Read the branch from .git/HEAD; never run git.
- Node 22: ~/.nvm/versions/node/v22.23.5/bin.
- Jest: --ci only, inside a perl alarm, never -u. In zsh, use ${=files}.
- Prove each fix by restoring the old lines from a /tmp copy, then cmp.
- The render helper findAll takes a tree, not a node; call node.findAll on a node.
- Fixed clock: jest.useFakeTimers({ now, doNotFake: ['setImmediate'] }), then reset useFoodStore.
- In the recipe Log flow there are two "Log" buttons; the last one is in the sheet.
- No simulator runs; that is row 23.