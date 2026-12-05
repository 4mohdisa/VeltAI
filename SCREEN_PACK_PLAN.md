# Screen pack plan (PHASE4_ROWS.md row 33)

The screens for the UI review pack, grouped by workflow. One line per expo-router screen
under `src/app`; `_layout.tsx` files and `+native-intent.tsx` (a link rewrite, not a
screen) are left out.

States are what a seeded user can reach, read from the code (skeleton or spinner =
loading, `EmptyState` or an empty-list message = empty, `LoadFailedNotice` or `ErrorState`
= error). "Static" marks a screen with no server read: it has one state, its data. Each
state is still to be confirmed on the simulator when it is captured.

Onboarding runs in this order: Welcome, Goal, Activity, Training days, Cuisine, Dietary,
Preview, Sign up, Measurements, Body type, Targets, Paywall, Done.

## Final status (round 1457)

Partial pack, time box ended. Captured 6 of 63 screens, plus launch.png (an extra Sign in
frame from the launch fix). Groups finished: 1 (Welcome and sign in). Group 2 (Onboarding) is
3 of 10. Groups left: the rest of group 2, and groups 3 to 13. The PDF is
/tmp/lume_screen_pack/Lume_screen_pack.pdf (2 pages) and the review prompt is
/tmp/lume_screen_pack/CHATGPT_PROMPT.md. Both stay outside the repo.

## 1. Welcome and sign in

| Screen | Route | File | States |
|---|---|---|---|
| Launch gate (redirects to tabs or onboarding) | `/` | `src/app/index.tsx` | loading |
| Welcome | `/onboarding` | `src/app/onboarding/index.tsx` | static |
| Sign up or sign in | `/onboarding/signup` | `src/app/onboarding/signup.tsx` | loading, data |

Status (round 1455): captured, 3 of 3, on the iPhone 17 Pro simulator (iOS 26.5) in light
mode against the local backend. Launch gate in its loading state, Welcome, and Sign in
(data) in local dev auth mode. The Sign in loading state was not captured. Every frame shows
the dev-only "Open debugger to view warnings" bar.

## 2. Onboarding

| Screen | Route | File | States |
|---|---|---|---|
| Goal | `/onboarding/goal` | `src/app/onboarding/goal.tsx` | static |
| Activity | `/onboarding/activity` | `src/app/onboarding/activity.tsx` | static |
| Training days | `/onboarding/training-days` | `src/app/onboarding/training-days.tsx` | static |
| Cuisine | `/onboarding/cuisine` | `src/app/onboarding/cuisine.tsx` | static |
| Dietary | `/onboarding/dietary` | `src/app/onboarding/dietary.tsx` | static |
| Preview | `/onboarding/preview` | `src/app/onboarding/preview.tsx` | static |
| Measurements | `/onboarding/measurements` | `src/app/onboarding/measurements.tsx` | static (empty fields and field errors) |
| Body type | `/onboarding/body-type` | `src/app/onboarding/body-type.tsx` | static |
| Targets | `/onboarding/targets` | `src/app/onboarding/targets.tsx` | static |
| Done | `/onboarding/done` | `src/app/onboarding/done.tsx` | static |

Status (round 1456): captured, 3 of 3 planned for this round (Goal, Activity, Training days),
3 of 10 in the group, on the iPhone 17 Pro simulator (iOS 26.5) in light mode against the
local backend. Each opened directly by deep link and shows a preselected default. On Training
days the dev-only "Open debugger to view warnings" bar covers the Continue button. Cuisine to
Done are still to capture.

## 3. Food

| Screen | Route | File | States |
|---|---|---|---|
| Food log (Today) | `/(tabs)/food` | `src/app/(tabs)/food.tsx` | loading, empty, error, data |
| Pick a day (food calendar) | `/food/calendar` | `src/app/food/calendar.tsx` | loading, error, data |
| Add menu | `/food/add` | `src/app/food/add.tsx` | static |
| Food search and detail | `/food/detail` | `src/app/food/detail.tsx` | loading, empty, error, data |
| Quick add | `/food/quick-add` | `src/app/food/quick-add.tsx` | loading, data |
| Barcode scan | `/food/barcode-scan` | `src/app/food/barcode-scan.tsx` | error, data |
| Photo capture | `/food/photo-capture` | `src/app/food/photo-capture.tsx` | loading, data |
| Label scan | `/food/label-scan` | `src/app/food/label-scan.tsx` | loading, data |
| Custom food | `/food/custom-food` | `src/app/food/custom-food.tsx` | static |
| My dishes | `/food/saved` | `src/app/food/saved.tsx` | loading, empty, error, data |
| My Meals (saved meals and recipes tabs) | `/food/meals` | `src/app/food/meals.tsx` | loading, empty, error, data (in `SavedMealsList` and `RecipesList`) |
| New recipe | `/food/new-recipe` | `src/app/food/new-recipe.tsx` | loading, empty, error, data |
| Meal history | `/food/history` | `src/app/food/history.tsx` | loading, empty, error, data |

## 4. Gym

| Screen | Route | File | States |
|---|---|---|---|
| Gym log (tab) | `/(tabs)/gym` | `src/app/(tabs)/gym.tsx` | loading, empty, error, data (cards in `src/components/gym`) |
| Log gym session | `/gym/log-session` | `src/app/gym/log-session.tsx` | loading, error, data |
| Gym session (check-in) | `/gym/session` | `src/app/gym/session.tsx` | loading, empty, error, data |
| My Workouts (templates) | `/gym/templates` | `src/app/gym/templates.tsx` | loading, empty, error, data |
| New or edit workout | `/gym/new-template` | `src/app/gym/new-template.tsx` | loading, empty, error, data |
| My Schedule | `/gym/schedule` | `src/app/gym/schedule.tsx` | loading, empty, error, data |
| Exercise progress | `/gym/exercise-progress` | `src/app/gym/exercise-progress.tsx` | loading, empty, error, data |
| Muscle focus | `/gym/muscles` | `src/app/gym/muscles.tsx` | loading, empty, error, data |
| Gym session history | `/gym/history` | `src/app/gym/history.tsx` | loading, empty, error, data |

## 5. Goals and daily summary

| Screen | Route | File | States |
|---|---|---|---|
| Summary (home) | `/(tabs)` | `src/app/(tabs)/index.tsx` | loading, error, data |
| Today's plan | `/dashboard/plan` | `src/app/dashboard/plan.tsx` | empty, data |
| Macros detail | `/dashboard/nutrition` | `src/app/dashboard/nutrition.tsx` | loading, error, data |
| Training detail | `/dashboard/training` | `src/app/dashboard/training.tsx` | loading, empty, error, data |
| This week detail | `/dashboard/week` | `src/app/dashboard/week.tsx` | loading, empty, error, data |
| Energy balance | `/energy` | `src/app/energy.tsx` | loading, empty, error, data |
| Goals (calorie and macro targets) | `/profile/goals` | `src/app/profile/goals.tsx` | loading, error, data |

## 6. Calendar and streaks

| Screen | Route | File | States |
|---|---|---|---|
| Streak detail | `/gym/streak` | `src/app/gym/streak.tsx` | empty, error, data |
| Apply streak freeze | `/gym/freeze` | `src/app/gym/freeze.tsx` | empty, error, data |

The food calendar is listed under Food and the gym month calendar is part of the Gym tab.

## 7. Settings and profile

| Screen | Route | File | States |
|---|---|---|---|
| Profile and settings list | `/profile` | `src/app/profile/index.tsx` | loading, error, data |
| Account | `/profile/account` | `src/app/profile/account.tsx` | loading, data |
| Preferences (units, diet, cuisine) | `/profile/preferences` | `src/app/profile/preferences.tsx` | loading, error, data |
| Privacy | `/profile/privacy` | `src/app/profile/privacy.tsx` | static |
| Connected apps | `/profile/integrations` | `src/app/profile/integrations.tsx` | loading, error, data |
| Scan calibration | `/profile/scan-calibration` | `src/app/profile/scan-calibration.tsx` | loading, empty, error, data |
| Support | `/profile/support` | `src/app/profile/support.tsx` | static |
| About | `/profile/about` | `src/app/profile/about.tsx` | static |

## 8. Subscription and paywall

| Screen | Route | File | States |
|---|---|---|---|
| Paywall (onboarding step) | `/onboarding/paywall` | `src/app/onboarding/paywall.tsx` | loading, error, data |
| Subscription | `/profile/subscription` | `src/app/profile/subscription.tsx` | loading, data |
| Thinking of leaving | `/profile/leaving` | `src/app/profile/leaving.tsx` | loading, empty, error, data |
| Win back | `/profile/winback` | `src/app/profile/winback.tsx` | static |

## 9. Consent

| Screen | Route | File | States |
|---|---|---|---|
| AI consent | `/ai-consent` | `src/app/ai-consent.tsx` | loading, error, data |
| AI hub (insights) | `/insights` | `src/app/insights.tsx` | loading, empty, error, data |
| Ask Lume | `/ai-query` | `src/app/ai-query.tsx` | empty, data |

The AI hub and Ask Lume sit here because they open behind AI consent.

## 10. Notifications

No screen of its own: the notification settings are a section of Profile
(`src/app/profile/index.tsx`, through `NotificationSettingsList`). Capture that section there.

## 11. Feedback

| Screen | Route | File | States |
|---|---|---|---|
| Help and feedback | `/profile/feedback` | `src/app/profile/feedback.tsx` | loading, error, data |

## 12. Legal

| Screen | Route | File | States |
|---|---|---|---|
| Privacy Policy | `/legal/privacy` | `src/app/legal/privacy.tsx` | static |
| Terms of Service | `/legal/terms` | `src/app/legal/terms.tsx` | static |

## 13. Delete account

| Screen | Route | File | States |
|---|---|---|---|
| Delete account | `/profile/delete-account` | `src/app/profile/delete-account.tsx` | loading, data |
