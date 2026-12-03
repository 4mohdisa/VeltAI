HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt), rounds 1122 to 1142

STATUS
Row 31 is still in soak. No PHASE4_ROWS.md row was newly built, and nothing is in progress. Last full gate (round 1142), all green: tsc 0 errors; Jest 514 of 514 suites, 4618 of 4618 tests, 10 snapshots; Go -race 49 packages ok; TestPG 101 run, 0 skipped. The only Go skips are TestLiveGeminiPhotoScan and TestLiveAnthropicInsights.

FIXES THIS SESSION (each has a test that fails without it)
- src/components/food/SavedMealsList.tsx: each Log now button has its own label. New key savedMeals.logName, en only. Test: savedMealsList.render.test.tsx.
- src/components/food/RecipesList.tsx: servings are formatted for the app language (1,5 in fr). units.ts group was exported, then renamed formatDecimal. Test: recipesListServings.render.test.tsx.
- src/components/feedback/FeatureRatingForm.tsx: a Help screen rating keeps lastPromptAt, so it no longer holds the chip back for 24 hours. Test: feedbackRatingChipHold.render.test.tsx.
- src/components/domain/NotificationSettingsList.tsx: when saves are refused, the screen goes back to the settings from before the first pending save. Test: notifications.twoRefusedWrites.render.test.tsx.
- src/lib/settings/store.ts and src/app/profile/goals.tsx: "Set my own" and "Reset to AI recommendation" start from serverGoals. Test: goalsSetOwnStartsFromRecommendation.render.test.tsx.
- src/lib/food/detailSubject.ts, src/app/food/saved.tsx and detail.tsx: a saved dish opened for a chosen meal logs into that meal. Test: savedDishLogsIntoChosenMeal.render.test.tsx.
- src/app/food/detail.tsx: valuesWithinLimit() runs the size check for the main and both secondary saves. Test: oversizedSecondarySaves.render.test.tsx.

DECISIONS (recorded in DECISIONS.md; Isa should confirm)
- The daily limit applies only to prompts the app shows unasked. A rating the user chooses to give is not the day's prompt. One assertion in feedbackRating.render.test.tsx changed.
- Custom goals start from the recommendation shown. In-session custom edits are replaced on AI then custom; custom mode is local only anyway.

WAITING ON ISA
- es and fr text for the English-only keys.
- The Prettier config.
- The Row 14a "Ask me" switch and "don't ask again".
- Whether a chip shown today should block a Help screen rating (canRateFeature).
- The shared units helper and the shared list hook.
- The ParameterForm.tsx cardio whole-number fields.
- The kcal-only Goals range message.

NOT FIXED
- Custom goals are never saved; "Saved as you type" is untrue (Phase 1 parked item).
- RecipesList.tsx line 160: kcal has no thousands separator.
- The quiet-hours steppers do not wrap past midnight.
- Two refused notification saves show two toasts.

GOTCHAS
- Read the branch from .git/HEAD; never run git.
- Node 22 is at ~/.nvm/versions/node/v22.23.5/bin.
- Jest: --ci only, inside a perl alarm, never -u.
- In zsh, a $files list needs ${=files} or Jest silently runs nothing.
- Prove each fix by restoring the old lines briefly and running its test.
- Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable.

NEXT
A one-screen bug read of Quick add, the screen the Add menu opens with ?slot=.