# Screen pack (PHASE4_ROWS.md row 33)

Every route in SCREEN_PACK_PLAN.md, grouped as in SCREEN_PACK.pdf. Captured 7 Dec 2026 on the
iPhone 17 Pro simulator (iOS 26.5), light mode, local test build with demo data. Raw PNGs stay
outside the repo. Every frame shows the dev-only debugger bar. Seeded data recapture is an owner
check (OWNER_CHECKS_phase4.md, Row 33).

## 1. Welcome and sign in

| No. | Screen | Route | State captured | Limitation |
|---|---|---|---|---|
| 1.1 | Launch gate | `/` | redirect: Sign in | no session after keychain reset |
| 1.2 | Welcome | `/onboarding` | data (static) |  |
| 1.3 | Sign in | `/onboarding/signup` | data (local dev auth mode) | no Clerk key, dev mode note shown |

## 2. Onboarding

| No. | Screen | Route | State captured | Limitation |
|---|---|---|---|---|
| 2.1 | Goal | `/onboarding/goal` | data (default picked) |  |
| 2.2 | Activity | `/onboarding/activity` | data (default picked) |  |
| 2.3 | Training days | `/onboarding/training-days` | data (default picked) |  |
| 2.4 | Cuisine | `/onboarding/cuisine` | data (default picked) |  |
| 2.5 | Dietary | `/onboarding/dietary` | data (default picked) |  |
| 2.6 | Preview | `/onboarding/preview` | data (static) |  |
| 2.7 | Measurements | `/onboarding/measurements` | data (empty fields) |  |
| 2.8 | Body type | `/onboarding/body-type` | data (nothing picked) |  |
| 2.9 | Targets | `/onboarding/targets` | data (from empty measurements) | shows 0 g protein, queued as a soak bug |
| 2.10 | Done | `/onboarding/done` | redirect: Summary | reminders sheet covers lower half (no tap tool) |

## 3. Home and goals

| No. | Screen | Route | State captured | Limitation |
|---|---|---|---|---|
| 3.1 | Summary (home) | `/(tabs)` | load error | no local sign-in (401); reminders sheet covers lower half (no tap tool) |
| 3.2 | Today's plan | `/dashboard/plan` | data (demo) |  |
| 3.3 | Macros detail | `/dashboard/nutrition` | data (demo), week load error | no local sign-in (401) |
| 3.4 | Training detail | `/dashboard/training` | load error | no local sign-in (401) |
| 3.5 | This week detail | `/dashboard/week` | load error | no local sign-in (401) |
| 3.6 | Energy balance | `/energy` | load error | no local sign-in (401) |
| 3.7 | Goals | `/profile/goals` | data (demo), targets load error | no local sign-in (401) |

## 4. Food

| No. | Screen | Route | State captured | Limitation |
|---|---|---|---|---|
| 4.1 | Food log (Today) | `/(tabs)/food` | data (demo), load error banner | no local sign-in (401); reminders sheet covers lower half (no tap tool) |
| 4.2 | Pick a day | `/food/calendar` | sheet over sign-in backdrop, load error | Sign in backdrop from cold launch capture; no local sign-in (401) |
| 4.3 | Add menu | `/food/add` | sheet over sign-in backdrop | Sign in backdrop from cold launch capture |
| 4.4 | Search and detail | `/food/detail` | sheet over sign-in backdrop (empty) | Sign in backdrop from cold launch capture |
| 4.5 | Quick add | `/food/quick-add` | sheet over sign-in backdrop (default) | Sign in backdrop from cold launch capture |
| 4.6 | Barcode scan | `/food/barcode-scan` | data (camera not allowed) | simulator has no camera |
| 4.7 | Photo capture | `/food/photo-capture` | data (camera not allowed) | simulator has no camera |
| 4.8 | Label scan | `/food/label-scan` | data (camera not allowed) | simulator has no camera |
| 4.9 | Custom food | `/food/custom-food` | sheet over sign-in backdrop (empty form) | Sign in backdrop from cold launch capture |
| 4.10 | My dishes (saved) | `/food/saved` | sheet over sign-in backdrop, demo data | Sign in backdrop from cold launch capture; no local sign-in (401) |
| 4.11 | My Meals | `/food/meals` | load error | no local sign-in (401) |
| 4.12 | New recipe | `/food/new-recipe` | data (empty) |  |
| 4.13 | Meal history | `/food/history` | load error | no local sign-in (401) |

## 5. Gym

| No. | Screen | Route | State captured | Limitation |
|---|---|---|---|---|
| 5.1 | Gym log (tab) | `/(tabs)/gym` | data (demo), load error banner | no local sign-in (401); reminders sheet covers lower half (no tap tool) |
| 5.2 | Log gym session | `/gym/log-session` | sheet over sign-in backdrop, load error | Sign in backdrop from cold launch capture; no local sign-in (401) |
| 5.3 | Gym session | `/gym/session` | load error | no local sign-in (401) |
| 5.4 | My Workouts | `/gym/templates` | load error | no local sign-in (401) |
| 5.5 | New workout | `/gym/new-template` | data (empty form) |  |
| 5.6 | My Schedule | `/gym/schedule` | load error | no local sign-in (401) |
| 5.7 | Exercise progress | `/gym/exercise-progress` | data (not enough data) | no exercise picked |
| 5.8 | Muscle focus | `/gym/muscles` | load error | no local sign-in (401) |
| 5.9 | Session history | `/gym/history` | data (demo) |  |
| 5.10 | Streak detail | `/gym/streak` | data (demo) |  |
| 5.11 | Streak freeze | `/gym/freeze` | sheet over sign-in backdrop, demo data | Sign in backdrop from cold launch capture |

## 6. Settings and account

| No. | Screen | Route | State captured | Limitation |
|---|---|---|---|---|
| 6.1 | Profile and settings | `/profile` | data (demo), gym load error | no local sign-in (401) |
| 6.2 | Account | `/profile/account` | data (demo) | demo email uses example.com |
| 6.3 | Preferences | `/profile/preferences` | data, diet load error | no local sign-in (401) |
| 6.4 | Privacy | `/profile/privacy` | data (static) |  |
| 6.5 | Connected apps | `/profile/integrations` | load error | no local sign-in (401) |
| 6.6 | Scan calibration | `/profile/scan-calibration` | load error | no local sign-in (401) |
| 6.7 | Support | `/profile/support` | data (static) | support email masked in the PDF |
| 6.8 | About | `/profile/about` | data (static) |  |
| 6.9 | Help and feedback | `/profile/feedback` | data (empty form) |  |
| 6.10 | Delete account | `/profile/delete-account` | data (step 1) |  |

## 7. AI and consent

| No. | Screen | Route | State captured | Limitation |
|---|---|---|---|---|
| 7.1 | AI consent | `/ai-consent` | data (consent not given) |  |
| 7.2 | AI hub (insights) | `/insights` | redirect: AI consent | consent not given |
| 7.3 | Ask Lume | `/ai-query` | data (empty) |  |

## 8. Paywall and subscription

| No. | Screen | Route | State captured | Limitation |
|---|---|---|---|---|
| 8.1 | Paywall | `/onboarding/paywall` | data (billing off in dev) | no RevenueCat key |
| 8.2 | Subscription | `/profile/subscription` | data (active in dev) | no RevenueCat key |
| 8.3 | Thinking of leaving | `/profile/leaving` | load error | no local sign-in (401) |
| 8.4 | Win back | `/profile/winback` | redirect: Subscription | plan shows active in dev |

## 9. Legal

| No. | Screen | Route | State captured | Limitation |
|---|---|---|---|---|
| 9.1 | Privacy Policy | `/legal/privacy` | data (static) |  |
| 9.2 | Terms of Service | `/legal/terms` | data (static) |  |
