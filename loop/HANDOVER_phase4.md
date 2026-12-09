HANDOVER: loop/phase4, rounds 472 to 487

ROWS
- Rows 36, 39, 41 and 42 remain built (Row 41 with owner checks pending). No row status changed this session; all work was Row 31 soak.
- Nothing is in progress.

LAST CHECK
- Round 485, full: tsc 0 errors; Jest 742 suites, 6,054 tests; Go race 50 packages ok, uncached. Rounds 486 and 487 ran only their own test files.

BUILT
- src/app/food/label-scan.tsx: the live total shows a dash for a blank or unreadable figure; fibre starts blank; a figure missing or null in the reply prefills blank.
- src/app/food/custom-food.tsx: 0 kcal saves as 0; blank is still blocked. customFood.calorieError reworded to "0 or more" in en, es and fr.
- backend/internal/scan/pipeline (types.go, gemini.go): the five per 100 g label figures are nullable; unread is null, never 0. The label prompt now asks Gemini for null.
- src/lib/api.ts: ScanLabelResult figures are number | null.
- src/components/forms/MultiSelectField.tsx: onChange also passes the tapped value; toggleValue is exported from src/components/forms.
- Quick-tap fix (two taps before a redraw dropped the first pick) in src/app/onboarding/cuisine.tsx, src/app/onboarding/dietary.tsx, src/app/profile/preferences.tsx (cuisine cards and diet picker) and src/components/feedback/FeatureFeedbackChip.tsx.

DECISIONS
- typedFigure and the label scan save path were left alone: Row 42 already blocks a blank save.
- src/app/profile/leaving.tsx is one choice by design, so the last tap wins; no code change, one test holds it.
- Callers that must not lose a tap rebuild from their own current list with toggleValue; MultiSelectField itself still computes from the last draw.

GOTCHAS
- zsh does not split a multi-line variable into arguments; pass test paths with $(...) directly.
- sheetVariant.test.ts is in the node project, not render.
- Render trees hold duplicate nodes per chip; de-duplicate labels in assertions.
- The Western tile label is "Western / Australian".
- The manager owns loop/NOTES_phase4.md; its label scan entries are stale.

NOT FIXED
- src/components/feedback/FeatureRatingForm.tsx not yet checked for the quick-tap drop.
- The new label prompt is untested against live Gemini.
- A negative label figure is clamped to 0 and shown as read.
- Continue double tap pushes onboarding steps twice (parked app-wide).
- Leaving: the same chip tapped twice before a redraw counts once.
- es and fr calorieError wording wants a native check.
- The other four feedback chip test files were not run after round 487.

NEXT
Soak round on FeatureRatingForm.tsx, then a full checkpoint.