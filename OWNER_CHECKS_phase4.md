# Owner checks: Phase 4

Steps only Isa can do, in the order to do them. Each says what, where and why.

## 1. First: approve the Gemini scan model before 1 Dec 2026

- [ ] **The live photo scan fails: Gemini answers 404 to `gemini-2.5-flash`.** It is the default of `LUME_GEMINI_SCAN_MODEL`, which both scan clients read. Google lists it as shut down on 1 Dec 2026 with `gemini-3.5-flash-lite` as the replacement. Approve the replacement model for photo, pipeline and label scans, set `LUME_GEMINI_SCAN_MODEL` to it, then rerun the live test.

## 2. Apple and RevenueCat

### Row 3: Sign in with Apple (owner steps)

1. Apple Developer portal, Identifiers: create or confirm the App ID for the `ios.bundleIdentifier` in `app.json`, with the Sign in with Apple capability ticked.
2. Apple Developer portal, Identifiers: create a Services ID, enable Sign in with Apple on it, and set its website URL to the Clerk return URL shown in step 4.
3. Apple Developer portal, Keys: create a Sign in with Apple private key and keep the .p8 file in a password manager or folder outside the repo, never in Git, notes or screenshots.
4. Clerk dashboard, development instance, SSO connections: enable Apple and enter the Services ID, your Team ID, the Key ID and the .p8 key contents there only.
5. Apple Developer portal, the Services ID from step 2: paste the redirect URL Clerk shows on the Apple connection into its Return URLs.
6. Clerk dashboard, development instance, allowed redirect URLs: add `lume://sso-callback` (the `scheme` in `app.json` plus the `sso-callback` path that `useSSO` uses).
7. Test "Continue with Apple" on the sign up screen with the development instance, on a real iPhone and on the Simulator, and confirm a new account and a returning account both sign in.

### Row 9: Apple Retention Messaging (owner steps)

The backend half is built and off by default (`RETENTION_MESSAGING_ENABLED`). Endpoints come from Apple's Retention Messaging API docs, read 27 Nov 2026: upload is `PUT https://api.storekit-sandbox.apple.com/inApps/v1/messaging/message/{messageIdentifier}` (production host `api.storekit.apple.com`), and Apple calls our `POST /api/webhooks/apple/retention` (Get Retention Message).

- [ ] Apple calls the Retention Messaging API a pre-release. Confirm Lume has access in App Store Connect.
- [ ] Create an App Store Connect API key for the App Store Server API. Set `APPLE_IAP_KEY_ID`, `APPLE_IAP_ISSUER_ID`, `APPLE_IAP_PRIVATE_KEY` and `APPLE_BUNDLE_ID` in `backend/.env` only, then run `go run ./tools/retention` from `backend/` with the flag on (sandbox only).
- [ ] Set the sandbox real-time URL with Configure Realtime URL and pass Apple's performance test (a reply within 700 ms) before any production use. The webhook does not check Apple's signature yet, because its reply is the same public message id for every caller.

### RevenueCat and StoreKit

- [ ] Row 6 RevenueCat sandbox webhook: in the RevenueCat sandbox project, add a webhook pointing at the local or tunnelled backend URL `/api/webhooks/revenuecat`, set its Authorization header value, and put the same value in REVENUECAT_WEBHOOK_AUTH in backend/.env only (never in the repo); then send a test purchase and confirm GET /api/subscription shows it.
- [ ] Row 7: set the RevenueCat iOS public key in the environment (EXPO_PUBLIC_REVENUECAT_IOS_KEY, never in the repo) for device and simulator runs; without it the purchases wrapper reports not configured.
- [ ] Row 7: select `storekit/Lume.storekit` in the Xcode scheme (Edit Scheme, Run, Options, StoreKit Configuration; steps in `storekit/README.md`), because `ios/` is protected.

## 3. Device and simulator checks

### Push (Row 10)

- [ ] On a real iPhone with a development build: allow notifications and confirm the push token is registered, then sign out and confirm it is removed (`src/lib/notifications/pushToken.ts`). Not checked on a device yet.

### Row 11: HealthKit device check (owner check pending)

The HealthKit bridge has landed (`@kingstinct/react-native-healthkit`, see HEALTH_BRIDGE.md; adapter `src/lib/health/healthKitModule.ts`, connected at app start), with the Settings switch and the read purpose text. It has only run against Jest mocks; no device has been checked. Everything below needs a new development build (the library is native) and a physical iPhone: the Simulator's Health app can't produce real step or active energy samples, and the HealthKit entitlement has to be on the build.

1. [ ] **Entitlement.** In the Apple Developer portal (https://developer.apple.com/account/resources/identifiers/list), open Lume's app ID and turn on the HealthKit capability.
2. [ ] **Prebuild.** Run `npx expo prebuild --clean` so the regenerated `ios/` carries the HealthKit entitlement and the Health purpose text from `app.json`.
3. [ ] **Development build.** Make a new development build and install it on a physical iPhone.
4. [ ] **Seed data.** On the iPhone, open Health > Browse > Activity > Steps > Add Data and add 5,000 steps for today. Do the same for Active Energy (300 kcal today) and Body Measurements > Weight (one entry this week). Record one workout in the Workout app or add one under Browse > Activity > Workouts.
5. [ ] **First ask.** Install the build, sign in, open Settings > Apple Health and turn it on. The system sheet must list only read items (Steps, Active Energy, Weight, Workouts) and no write items. Check that the purpose text in the sheet matches the app's wording.
6. [ ] **Grant all.** Turn every item on and tap Allow. The switch must turn on and stay on. Today's steps and active energy, this week's weight and the workout must show in the app with the values seeded above.
7. [ ] **Deny one.** In the Health app, go to Profile (top right) > Privacy > Apps > Lume and turn Steps off. Return to Lume and pull to refresh: the seeded 5,000 steps (or any older cached value) must no longer show, while the other kinds still show. Decided: reads have no denied state, so the app shows this the same as no step data.
8. [ ] **Deny all at first ask.** Delete the app, reinstall, sign in, turn the switch on and tap Don't Allow. iOS never reports a denied read, so the switch turns on with no data: nothing from Health may show anywhere, and the app must not ask again on its own. The switch stays off, with "Couldn't connect Apple Health.", only when the HealthKit request itself fails.
9. [ ] **No writes.** After using the app for a day, open Health > Browse for each kind > Data Sources & Access > Lume: Lume must appear under reading only, with no samples written by Lume.
10. [ ] **Sign out.** Sign out and sign in as a different test account: no Health values from the first account may show until the switch is turned on again.
11. [ ] **Weight on Goals.** With the switch off, open Settings: the Apple Health switch must show (it is hidden in builds without HealthKit). Turn it on and allow Weight (Body Mass) on the sheet. In the Health app, open Browse > Body Measurements > Weight > Add Data and add a weight for today. Back in Lume, open Goals: the weight trend must include today's Health weight, and the Your progress change must count it.

### App and simulator

- [ ] **Row 2.1 simulator check of the Total gym days tile.** Not run: no existing seed path gives a user more than 200 distinct gym dates (`backend/tools/seed` tops out at 59 for `seed_long_streak`, `backend/scripts/seed_local.sql` has 2). Seed users also have seed_ Clerk ids, so the E2E_EMAIL account cannot sign in as one. Decide whether to add 250 or more gym dates for the E2E account in a seed path, then rerun the check.
- [ ] **Row 2b step 1e launch gate 401 route needs a simulator check.** On launch, a signed-in user whose onboarding status check returns 401 is now sent to `/onboarding/signup?mode=signin` with the session expired message (`src/app/index.tsx`). Check it on the simulator: Clerk may still report an active session until it is cleared, so signing in again there may fail or loop.
- [ ] **Row 2b onboarding answers survive an expired session (simulator check).** Mid-onboarding, let the Clerk session expire or revoke it in the Clerk development dashboard, then confirm on the simulator that the app opens sign-in with the session expired message and that, after signing in again, the onboarding answers and saved step are still there. A deliberate sign-out from Profile should still clear everything.
- [ ] Simulator: confirm signup 401 ends the session and keeps onboarding answers after a real Clerk expiry.
- [ ] Simulator: confirm the paywall 401 route (onboarding submit with an expired session) ends the Clerk session, keeps the onboarding answers and opens sign-in with the session expired message.
- [ ] Confirm English grams from 1,000 up now show a separator (for example 1,234 g, formatGrams and formatMacro in src/lib/formatting.ts); below 1,000 English is unchanged.
- [ ] Row 6b launch check for returning users: a user whose device already finished onboarding now waits for GET /api/onboarding on every app launch (a spinner until it answers), so a refused plan opens the paywall instead of the tabs. Offline, the app still opens the tabs. Confirm this launch wait is acceptable on a real device and a slow connection.
- [ ] Row 2b: run the sign up and onboarding Maestro flow, shared with Row 23.
- [ ] Row 8 simulator flow, `.maestro/row8_subscription_states.yaml` (written, not run):
  1. Install Maestro (see Maestro install below).
  2. Sign in by hand on the iPhone 17 Pro (iOS 26.5) simulator with the E2E test account. Sign in is a one-time email code, so the flow cannot enter it; an E2E address with `+clerk_test` in it would let a flow use Clerk's development test code.
  3. Point the local backend at `lume_test_local` or `lume_local`. The running backend uses the database `lume` on 127.0.0.1:55432, which is not one of those names, so no state was set this round.
  4. Before each run, set the test user's row in that local database only, then run the flow with the matching `-e STATE=`:
     - expired: `UPDATE subscriptions SET status = 'expired', expires_at = now() - interval '1 day' WHERE user_id = '<clerk user id>';`
     - cancelled: `UPDATE subscriptions SET status = 'cancelled', expires_at = now() + interval '7 days' WHERE user_id = '<clerk user id>';`
     - past_due: `UPDATE subscriptions SET status = 'past_due', expires_at = now() + interval '7 days' WHERE user_id = '<clerk user id>';`
  5. Screenshots land in /tmp/lume_r23/.
- [ ] Sign in by hand on the simulator (E2E_EMAIL and E2E_PASSWORD are set, but sign in is a one-time email code), run `.maestro/row23_tabs.yaml`, then log one food and screenshot the feedback chip to /tmp/lume_r536.
- [ ] Row 27 2 hour run (needs Maestro, see Row 23, and a simulator sign in): open the app, run `caffeinate -i node scripts/soak-watch.mjs --pid <Lume app PID>`, start `.maestro/row27_soak.yaml` (command in its header), and keep its output outside the repo.
- Offline direct open of a gym workout cannot save until reconnect, and closing the app loses it. Save anyway on the already-logged sheet is kept as a confirm (decision 604).

- [ ] Row 31 item 3: on a real iPhone, sign in, restart the phone and open Lume straight after the first unlock. It must reach the tabs, or show onboarding briefly and then the tabs, without asking you to sign in again (real Keychain timing cannot be checked in tests).

## 4. Store metadata

- [ ] **Row 12a App Store privacy label.** Answer the App Store Connect privacy questions to match `app.json` `ios.privacyManifests` and `PRIVACY_DATA.md`: product interaction (linked, analytics), other diagnostic data (linked, app functionality and analytics), crash data (not linked), customer support, photos, health, fitness and other user content (linked, app functionality), no tracking. Account data (email and name through Clerk, user ID) is not in `PRIVACY_DATA.md` or the manifest yet; decide how to declare it.
- [ ] **Row 12a account data on the App Store privacy label.** In App Store Connect > App Privacy > Data Types, add Contact Info > Email Address, Contact Info > Name and Identifiers > User ID. For each one answer: used for App Functionality only; linked to the user's identity: yes; used for tracking: no. This matches `PRIVACY_DATA.md` (Account data) and `app.json` `ios.privacyManifests`.
- [ ] Row 30: set the monthly and annual prices in App Store Connect, each with a 7 day free trial. The repo holds no real price (those in `storekit/Lume.storekit` are test values), so `CONFIG.md` says 'set in App Store Connect'.
- [ ] Age rating, the review demo account and the store URLs: set in App Store Connect (drafts in `APP_STORE_METADATA.md`).

## 5. Copy approvals

### English

- [ ] Row 5 consent copy: the Who receives it text names the insight summary for Anthropic; the brief also names questions. Isa decides the wording and the consent version (none is stored yet; profiles.ai_consent_at holds only the date).
- [ ] Row 5: approve or change the 'Who receives it' consent wording (current text: Google Gemini for photo scans and for insights; Anthropic receives the insight summary only if the backup AI provider is switched on).
- [ ] Row 2b: sign off the dead end 7 copy (the paywall plans unavailable message).
- [ ] Approve the two messages in `backend/internal/retention/apple.go` (keep_progress, keep_insights). They are English only; es and fr text is still to come.
- [ ] Row 10a notification defaults: approve or change breakfast 08:00, lunch 12:30, snacks 15:30, dinner 18:30, workout 17:00, streak at risk 20:00, weekly summary Sunday 18:00, promotional Saturday 11:00 (only after opt in) and quiet hours 22:00 to 07:00 (src/lib/notifications/schedule.ts and types.ts), and say whether workout reminders should follow the training days chosen in onboarding.
- [ ] **Terms say there is a free tier; the app has none.** `legal.terms.sections.freeTier` in en.json describes a free tier, but the paywall saves onboarding only with a trial or plan (`src/app/onboarding/paywall.tsx:6`). Decide which is true and have the Terms wording changed with the legal review.
- [ ] Approve the win back, leaving and Summary gym error copy, and the web legal and FAQ wording.

### es and fr (the app is English only at launch)

- [ ] **Row 2.3 es and fr range separator.** `dashboard.rangeSeparator` is " – " in en, es and fr (week screen date range). Decide whether es and fr should use another form, for example "al" or "au".
- [ ] **Row 12a es and fr camera prompt.** Review `src/lib/i18n/infoPlist/es.json` and `fr.json`. They translate the camera plugin text, which is the prompt iOS shows. `app.json` also has a longer `infoPlist.NSCameraUsageDescription` that the plugin text overrides; decide which wording to keep (removing one needs `src/__tests__/productName.test.ts` changed).
- [ ] Review R217 es and fr wording for onboarding.preview (title, createAccount, trialNote, the 8 cuisine lines, targets, portions, halal) in src/lib/i18n/locales/es.json and fr.json. All are agent translations.
- [ ] Review R219 es and fr wording for onboarding.done in src/lib/i18n/locales/es.json and fr.json: title es 'Todo listo', fr 'Tout est prêt'; welcomeToast es '¡Te damos la bienvenida a Lume!', fr 'Bienvenue sur Lume !'. All are agent translations.
- [ ] Row 2b paywall es and fr wording needs review: keys under onboarding.paywall in src/lib/i18n/locales/es.json and fr.json (17 keys, including features.*, trialNote, plansUnavailable, storeError, submitFailed, restore, restoring, noSubscription).
- [ ] Review R224 es wording for onboarding.validation.ageMissing: 'Añade tu edad antes de terminar la configuración.' (agent translation).
- [ ] Review R224 fr wording for onboarding.validation.ageMissing: 'Ajoutez votre âge avant de terminer la configuration.' (agent translation).
- [ ] Review R224 es wording for onboarding.validation.ageRange: 'Tu edad debe estar entre 13 y 120 años.' (agent translation).
- [ ] Review R224 fr wording for onboarding.validation.ageRange: 'Votre âge doit être compris entre 13 et 120 ans.' (agent translation).
- [ ] Review R224 es wording for onboarding.validation.sexMissing: 'Elige una opción de sexo antes de terminar la configuración.' (agent translation).
- [ ] Review R224 fr wording for onboarding.validation.sexMissing: 'Choisissez une option pour le sexe avant de terminer la configuration.' (agent translation).
- [ ] Review R224 es wording for onboarding.validation.heightMissing: 'Añade tu altura antes de terminar la configuración.' (agent translation).
- [ ] Review R224 fr wording for onboarding.validation.heightMissing: 'Ajoutez votre taille avant de terminer la configuration.' (agent translation).
- [ ] Review R224 es wording for onboarding.validation.heightRange: 'Tu altura debe estar entre 100 y 250 cm.' (agent translation).
- [ ] Review R224 fr wording for onboarding.validation.heightRange: 'Votre taille doit être comprise entre 100 et 250 cm.' (agent translation).
- [ ] Review R224 es wording for onboarding.validation.weightMissing: 'Añade tu peso antes de terminar la configuración.' (agent translation).
- [ ] Review R224 fr wording for onboarding.validation.weightMissing: 'Ajoutez votre poids avant de terminer la configuration.' (agent translation).
- [ ] Review R224 es wording for onboarding.validation.weightRange: 'Tu peso debe estar entre 30 y 300 kg.' (agent translation).
- [ ] Review R224 fr wording for onboarding.validation.weightRange: 'Votre poids doit être compris entre 30 et 300 kg.' (agent translation).
- [ ] Review R224 es wording for onboarding.validation.activityMissing: 'Elige tu nivel de actividad antes de terminar la configuración.' (agent translation).
- [ ] Review R224 fr wording for onboarding.validation.activityMissing: 'Choisissez votre niveau d'activité avant de terminer la configuration.' (agent translation).
- [ ] Review R224 es wording for onboarding.validation.goalMissing: 'Elige tu objetivo antes de terminar la configuración.' (agent translation).
- [ ] Review R224 fr wording for onboarding.validation.goalMissing: 'Choisissez votre objectif avant de terminer la configuration.' (agent translation).
- [ ] Review R224 es wording for onboarding.validation.targetWeight: 'Tu peso objetivo no parece correcto — revísalo antes de terminar la configuración.' (agent translation).
- [ ] Review R224 fr wording for onboarding.validation.targetWeight: 'Votre poids cible semble incorrect — vérifiez-le avant de terminer la configuration.' (agent translation).
- [ ] Review R226 es wording for onboarding.sessionExpired: 'Tu sesión ha terminado. Vuelve a iniciar sesión para continuar.' (agent translation).
- [ ] Review R226 fr wording for onboarding.sessionExpired: 'Votre session a pris fin. Reconnectez-vous pour continuer.' (agent translation).
- [ ] Row 2b step 1d es and fr wording needs review: onboarding goal and activity keys (onboarding.goal*, onboarding.activity*), onboarding.measurements, onboarding.bodyType, onboarding.cuisine (title, subtitle, options), onboarding.dietary (title, subtitle, options), onboarding.targets and the shared back label (common.goBack) in src/lib/i18n/locales/es.json and fr.json (agent translations).
- [ ] es and fr wording needs review: healthDisclaimer.text in src/lib/i18n/locales/es.json and fr.json (agent translation).
- [ ] es and fr wording needs review: goals.loadFailed in src/lib/i18n/locales/es.json and fr.json (agent translation).
- [ ] es and fr wording needs review: customFood.saveButton (Save food) in src/lib/i18n/locales/es.json and fr.json (agent translation).
- [ ] es and fr wording needs review: the kJ unit string insights.brainProfile.typicalIntakeValueKj in src/lib/i18n/locales/es.json and fr.json (agent translation).
- [ ] es and fr wording needs review: dashboard.energyTarget in src/lib/i18n/locales/es.json and fr.json (agent translation).
- [ ] es and fr wording needs review: scanCards.noBreakdown in src/lib/i18n/locales/es.json and fr.json (agent translation).
- [ ] es and fr wording needs review: the Terms health disclaimer legal.terms.healthDisclaimer in src/lib/i18n/locales/es.json and fr.json (agent translation, legal text).
- [ ] es and fr wording needs review: barcodeScan.lookupFailedTitle, lookupFailedReason and lookupFailedHint in src/lib/i18n/locales/es.json and fr.json (agent translation, barcode network error).
- [ ] es and fr wording needs review: calendar.loadFailedTitle and calendar.loadFailedMessage in src/lib/i18n/locales/es.json and fr.json (agent translation, calendar error state).
- [ ] es and fr wording needs review: food.loggedDaysFailed in src/lib/i18n/locales/es.json and fr.json (agent translation, Food tab logged-days notice).
- [ ] Row 2b: write the es and fr text for onboarding.measurements.heightRangeIn and onboarding.targets.caloriesRange (English only for now).

## 6. Deploy the backend before the app

- [ ] **Deploy the backend before any app release.** Analytics rejects a whole batch that holds an event name the server does not know. The order is in `HOSTING_CHECKLIST.md`.
- [ ] **AFCD licence.** Open https://foodstandards.gov.au/science-data/monitoringnutrients/afcd/datauserlicenceagreement
  in a browser and confirm the points marked "read only as a summary" in
  `legal/AFCD_LICENCE.md`: commercial use, share-alike for derived data, and
  the exact attribution. Adjust the FSANZ credit in the Terms if needed
  (`src/app/legal/terms.tsx` and `web/lib/legal.ts`).
- [ ] **Load the AFCD into each database you deploy.** The migration only
  creates the empty `afcd_foods` table; search falls back to Open Food Facts
  until it is loaded. The importer refuses non-local databases on purpose.
  Locally:

  ```sh
  curl -fLo /tmp/afcd-nutrient-profiles.xlsx \
    'https://www.foodstandards.gov.au/sites/default/files/2025-12/AFCD%20Release%203%20-%20Nutrient%20profiles.xlsx'
  cd backend && DATABASE_URL=postgres://...@127.0.0.1:55432/lume go run ./tools/afcd /tmp/afcd-nutrient-profiles.xlsx
  ```

  For the hosted database, decide how you want to load it (for example, export
  the local table with `pg_dump --data-only -t afcd_foods` and restore it).
- [ ] **Rotate the Gemini test key.** The value of `LUME_TEST_GEMINI_API_KEY` was printed in full in an earlier session's output (1 Dec 2026, round 686). Revoke it, create a new one, update `backend/.env` and the shell environment, and clear that session's transcript and any saved copy of it.
- [ ] **Gemini billing cap.** Set a spend cap on the `GEMINI_API_KEY` in Google
  AI Studio. It now runs insights, the morning brief and Ask Lume as well as
  scans. `ANTHROPIC_API_KEY` can be removed unless you switch on
  `LLM_PROVIDER=claude`.
- [ ] **Set `LUME_TIMEZONE=Australia/Sydney`** on the server. The app sends its
  own time zone with every request; this is only the fallback, and it is the
  zone the background insight sweep uses for meal timing.
- [ ] **Read `AI_COSTS.md`** and compare it with the first week of real usage in
  Google AI Studio.
- [ ] Push loop/phase4 and confirm the CI workflow runs green on GitHub (Isa only).
- [ ] **Pin the Go patch version.** In `backend/Dockerfile`, pin `golang:1.26.11-bookworm` or later at the next deploy, and rerun govulncheck on the image. `backend/go.mod` now needs Go 1.26.11, so a build on an older cached `golang:1.26-bookworm` image can fail.
- [ ] **Apply `supabase/migrations/20261130000001_feedback_feature_rating.sql` to hosted Supabase before deploying the backend.** The deploy order matters: without it every feedback save and My feedback read fails. The old backend keeps working after it is applied.
- [ ] **Apply `supabase/migrations/20261201000001_food_logs_user_food_name_idx.sql` to hosted Supabase at a quiet time.** It adds one index and blocks food log writes while it builds. The backend works with or without it.
- [ ] **Apply `supabase/migrations/20261201000002_scan_sessions_food_log_set_null.sql` to hosted Supabase with the normal migration step.** Until then, deleting a scanned food on the hosted backend returns 500.
- [ ] **Check the unit columns, then apply `supabase/migrations/20261205000001_body_unit_checks.sql` and `supabase/migrations/20261205000002_gym_unit_checks.sql` to hosted Supabase.** They add check constraints: `onboarding.height_unit` cm or in, `onboarding.weight_unit`, `goals.weight_unit`, `gym_exercises.weight_unit` and `template_exercises.planned_weight_unit` kg or lb, null allowed. Any existing row with another value makes the file fail and roll back whole, so run this first and fix or null out any row it returns:

  ```sql
  select 'onboarding.height_unit' as col, height_unit as val, count(*) from onboarding where height_unit not in ('cm', 'in') group by 2
  union all select 'onboarding.weight_unit', weight_unit, count(*) from onboarding where weight_unit not in ('kg', 'lb') group by 2
  union all select 'goals.weight_unit', weight_unit, count(*) from goals where weight_unit not in ('kg', 'lb') group by 2
  union all select 'gym_exercises.weight_unit', weight_unit, count(*) from gym_exercises where weight_unit not in ('kg', 'lb') group by 2
  union all select 'template_exercises.planned_weight_unit', planned_weight_unit, count(*) from template_exercises where planned_weight_unit not in ('kg', 'lb') group by 2;
  ```

  The backend already refuses other values, so deploy it with or before these files.
- [ ] **Choose the hosted pool size.** The server now defaults to 10 connections unless `LUME_DB_MAX_CONNS` or `pool_max_conns` says otherwise. Keep the total across instances below the database's connection limit.
- [ ] Row 30: in hosting, rename any variable that still has the old product prefix to `LUME_*` (old names still work, with a warning) and remove the old daily free scans variable (nothing reads it); in production Clerk, allow the `lume://` scheme, not `veltai://`.

## 7. Decisions that block no step above

- [ ] Decide whether unsent saves are kept or cleared after an expired session.
- [ ] Row 2b plan-ready summary screen: decide whether to add a summary of the answers between targets and paywall (src/app/onboarding). The notes disagree on whether it was approved.
- [ ] Row 5a consent version: consent is stored as a timestamp only (profiles.ai_consent_at). Decide whether to add a consent version so a changed disclosure asks everyone again. If yes, choose what happens to users who consented before versions existed: keep their consent or ask again.
- [ ] Row 5a consent read error: when the database cannot read a user's AI consent, every AI route (POST /api/scan, /api/scan/pipeline, /api/scan/label, /api/ai/brain/rebuild, /api/ai/query and GET /api/ai/morning-brief) refuses with 500 "failed to check AI consent". A 403 ai_consent_required would show a user who already agreed the consent screen again during a database hiccup, so it stays 500. If you want 403, it is a one line change in requireScanConsent (backend/internal/scan/scan.go) plus one test row in TestRequireScanConsent, and the same change in requireAIConsent (backend/internal/ai/ai.go).
- [ ] Row 2b: decide whether target weight stays required on measurements for the lose and muscle goals.
- [ ] **Scope ruling for the 70 percent target.** Every in-app `internal/` package is at 70 percent or more with all tests counted (`BACKEND_COVERAGE.md`). Decide whether `cmd/server` (7.6%), `scripts` (2.5%), `tools/afcd` (0.0%), `tools/retention` (0.0%), `tools/seed` (21.5%) and `internal/db` (0.0%) must also reach 70 percent, or are out of scope.
- [ ] **NUL byte answers 500.** A string input holding a NUL byte gets a 500 on 103 routes and fields (nothing is written). Approve one shared guard that answers 400 for a NUL in the path, the query, `httpx.Decode` and the debug report and scan pipeline decoders (SECURITY_TEST_REPORT.md Part B).
- [ ] **Outbound clients follow redirects to other hosts.** None sets `CheckRedirect`, so an upstream redirect would carry the USDA key and the Gemini and Claude key headers to another host. Approve a redirect guard that refuses other hosts on every outbound client (SECURITY_TEST_REPORT.md Part C).
- [ ] **`LUME_TEST_ANTHROPIC_API_KEY` is not set**, so the live Anthropic insights test is parked. Set a capped test key in the environment, then from `backend/` run `LUME_TEST_LIVE_AI=1 go test -count=1 -v -run TestLive ./tests/ai_live`.
- [ ] **Live USDA and Open Food Facts calls (owner check pending).** Needs `USDA_API_KEY` in the environment and a daily call budget; the tests use fixtures only, so no live answer has been checked.
- [ ] Row 26: notification settings (all on, all off, quiet hours) are device only. Isa to rule on server storage (table, API, sync).
- [ ] **Row 31, bug 20: unit choices are not kept.** The Preferences unit toggles (src/app/profile/preferences.tsx) set the in-memory settings store only, so every launch starts again from the default units. Keeping them needs a backend route (or an approved device-only store). Isa to rule.
- [ ] **Withdrawn and never answered AI consent are both `profiles.ai_consent_at` NULL.** Seeded withdrawn users differ only by `updated_at` later than `created_at`, which any profile edit also causes. Decide whether a withdrawal must be recorded.
- [ ] **Row 31: a withdrawal answered after a switch to another account.** A withdraws, the account switches to B before the answer, the device record still says yes, and A's consent could be sent again after a restart (found by reading the code, not reproduced). Decide whether to store the withdrawal under A's name after A has left, which changes the round 799 rule.
- [ ] **Row 31: a withdrawal finished after leaving the Privacy screen.** It is stored and its toast still shows, as the screen is not part of the answer. Decide whether leaving the screen should count as dropping it; in that case, as when A withdraws, the account switches to B before the answer and the device record still says yes, A's consent could be sent again after a restart.

## Launch blockers (row 32)

Details are in LAUNCH_ERRORS.md.

- [ ] **Expo SDK 57 for the Hermes memory regression.** expo@56.0.24 ships Hermes V1 250829098.0.10; the fix needs expo@57.0.9 or later (or React Native 0.86.2). Item 10.
- [ ] **Clerk peer dependencies expo-auth-session and react-dom.** @clerk/clerk-expo needs both and neither is installed directly; the SDK 57 copies of expo-constants, expo-linking, expo-web-browser and expo-application nested under expo-auth-session come from this. Items 3, 4, 6 to 9.
- [ ] **Clerk 2.19.42 installed against the 2.20.4 pin.** package.json has `^2.19.31`. Decide whether to move to 2.20.4.
- [ ] **Nested react-native-screens 4.30.1.** (fixed in code, Isa to tick) It is under expo-router from the earlier 4.25.2 install. The top level is now 4.26.2, which satisfies expo-router's `^4.26.0`, so `npm dedupe react-native-screens` should remove it.
- [ ] **43 optional platform packages missing from package-lock.json.** `npm install --dry-run` lists lightningcss, @unrs/resolver-binding and @sentry/cli builds for Linux, Windows, Android and wasm. A plain `npm install` would add them to the lock file; decide whether to run it. Item 25.
- [ ] **35 npm audit findings** (22 moderate, 12 high, 1 critical). Run `npm audit` to list them; `npm audit fix` has not been run.
- [ ] **Yellow 'Open debugger to view warnings' bar in local dev mode.** It is expected while the Clerk and RevenueCat development keys are absent: the two warnings in src/lib/auth/clerkEnv.ts:18 and src/lib/billing/purchases.ts:97 are intentional. Isa may hide them locally or add the keys.

## Post launch UI

From the Row 14b design intent audit (DESIGN_INTENT.md, Fix list). Major visual changes, parked until after launch.

- [ ] A session detail screen, opened from Gym history rows and calendar days.
- [ ] Store every set of a session, not only the top set (backend shape change plus new history and volume views).
- [ ] An entry point for recipes (food/meals and food/new-recipe are unreachable today), or remove the feature.
- [ ] A discoverable way to delete a whole meal (long press only today).
- [ ] A visible step label in onboarding in place of the dots.
- [ ] A per-muscle drill-down on the Muscles screen once per-muscle data exists.
- [ ] Post launch UI item (Fix 24): drop the onboarding training-days step, which nothing reads; needs your ruling.
- [ ] Post launch UI item (Fix 25): remove the Profile rows repeated in Privacy and Subscription and keep one feedback path; needs your ruling.
- [ ] Decide on a project Prettier config that matches the house style (single quotes, wider lines), then format the repo once. Until then prettier --check fails on 66 src/app files and is not a gate.

## Maestro install

Install Maestro: curl -Ls https://get.maestro.mobile.dev | bash

## Test database guard (round 1490)

Nothing new is needed: `verify:go`, `verify:migrations` and `db:reset` refuse to run unless LUME_TEST_DATABASE_URL names a local lume_test or lume_local database.

## Decisions for Isa (Row 31)

- Round 1576: (1) a serving edited then edited back can drift a few kcal, because basisOf rescales from the row's rounded saved values; keep a per 100 g basis on logged rows, or accept the drift? (2) backend/internal/goals/goals.go:405 uses a 1200 kcal floor when sex is unknown, the app uses 1500; align them?
- Round 1580: a saved food or meal the server refuses with a 4xx other than 401 stays in the list with no message. Show a message and drop it, or leave it for the next refresh?
- Soak round 1 (7 Dec), Goals screen, behaviour unchanged: (a) switching to Custom with no measurements stores zero targets (0 kcal and 0 g for every macro), below the calorie floor the app enforces elsewhere, and Reset to recommended does the same; disable Custom until measurements exist, or start it at the calorie floor? (b) changing Goal or Activity with no measurements shows 'Couldn't save your change. Try again.', but trying again never works; say to add measurements instead (a new string), or disable both rows until they exist?

## Row 33 screen pack

- [ ] **Seeded data recapture.** Add a Clerk development publishable key to the local env and a sign in path for an example.test seed user, or approve a local only backend auth bypass, then re-run the screen pack capture (scripts in /tmp/lume-soak/pack/).
- [ ] **Tap tool.** Approve a tap tool (Maestro with Java, or idb) to dismiss the reminders sheet on tab screens (2.10, 3.1, 4.1, 5.1 in SCREEN_PACK.md).
- [ ] **Legal text.** The legal screens (9.1 Privacy Policy, 9.2 Terms of Service) show 'Pending legal review' placeholders; they need reviewed legal text before launch.
- [ ] **Support address.** Decide whether the support address shown on 6.7 Support may be a Gmail address.
- [ ] **Row 42 measurements.** Continue on the onboarding measurements screen is now disabled until age, height and current weight are valid, with a line above it naming each one still blank (your 7 Dec choice). Add your measurements on Goals opens the onboarding measurements screen, as no Settings screen edits measurements. Confirm, or ask for a Settings editor.
- [ ] **Row 42 unknown figures wording.** Check the en wording of food.energyUnknownHint ("This food has no energy figure. Tap the dash to enter one."), food.macrosUnknownHint ("This food is missing protein, carbs or fat. Tap it to enter them.") and labelScan.figuresNeeded ("Enter calories, protein, carbs and fat per serving to save. Type 0 if the label shows none."); all three are en only for now. Also decide whether custom food should require all three of protein, carbs and fat (it does now; a typed 0 saves).
- [ ] **Custom food hint wording (round 462).** Check the wording of the new en-only hint customFood.caloriesNeeded ("Enter calories per 100g to save.").
- [ ] **Custom food calories placeholder (round 462).** The calories placeholder still reads kcal; a dash would need scanCards.strings.render.test.tsx changed, so Isa decides.
- [ ] **Custom food sheet fallback (round 462).** Confirm the Food tab is the right fallback for the custom food sheet, not /profile.
- [ ] **Row 36 trimmed image shapes.** The @2x and @3x copies of the same onboarding clay image now have slightly different aspect ratios after trimming (for example activity_light 112x92 against 168x136). Check the Goal, Activity, Training days and Cuisine images on a device.
- [ ] **Row 36 reuse of OptionCard and CUISINE_OPTIONS.** No new ClayGraphic component was built: the clay PNGs are shown through OptionCard's image slot (Goal, Activity, Training days) and CUISINE_OPTIONS (Cuisine and Settings > Preferences). Confirm this reuse, or ask for a separate drawn component.
- [ ] **Row 35 legal site.** The app's Privacy Policy and Terms links now open https://lume.fit/privacy and https://lume.fit/terms. lume.fit is not live: deploy web/ to lume.fit before App Store submission, then confirm both pages load from sign-up and the paywall.
- [ ] **Row 41 (c) official Connect with Strava button.** Download Strava's official button zip from https://developers.strava.com/downloads/1.1-Connect-with-Strava-Buttons.zip (linked from https://developers.strava.com/guidelines/), and place the orange 48 px button file unchanged at `assets/brand/strava/btn_strava_connect_with_orange.svg`, recording its source and SHA-256 in BRAND_ASSETS.md. Reason: Strava's guidelines say its OAuth link must use the official Connect with Strava button and that Strava marks must never be redrawn; until the file is in the repo, the Strava card uses the app's own Button with the plain words "Connect with Strava".
- [ ] **Row 41 Strava logo licence and zip (round 459).** Confirm you accept the Strava API Agreement and Brand Guidelines (https://developers.strava.com/guidelines/) that the Compatible with Strava logo is used under; no separate licence is published. Confirm the file in assets/brand/strava came from the official zip https://developers.strava.com/downloads/1.2-Strava-API-Logos.zip (SHA-256 in BRAND_ASSETS.md, checked again on 10 Dec). To show Powered by Strava as a logo on gym history, say so: its file is in the same zip and is not in the repo. The WHOOP terms are the next item.
- [ ] **Row 41 Powered by Strava file for gym history (round 460).** Download https://developers.strava.com/downloads/1.2-Strava-API-Logos.zip (linked from https://developers.strava.com/guidelines/), take one Powered by Strava logo SVG from its Powered by Strava folder and place it unchanged in `assets/brand/strava/`, recording its file name, source and SHA-256 in BRAND_ASSETS.md. Until then `src/app/gym/history.tsx` shows the words "Powered by Strava" as text on imported sessions.
- [ ] **Row 41 brand assets (WHOOP).** Strava is done (see BRAND_ASSETS.md). The WHOOP download needs you, because it means accepting terms: open https://developer.whoop.com/docs/developing/design-guidelines/ and, if you accept the WHOOP Privacy Principles (https://www.whoop.com/privacy/whoop-privacy-principles/) and Terms of Use (https://www.whoop.com/termsofuse/) that the page says a download agrees to, download the logo zip (`WHOOP - Logos-771dd7bce35d93f93653f2ae3225916a.zip`) and the Brand and Design Guidelines PDF (`WHOOP - Brand & Design Guidelines-bdea3554e94b4ea09e68695b1e8dc8e7.pdf`), both linked on that page, then put the permitted logo file in assets/brand/whoop/ and record its source and rules in BRAND_ASSETS.md. BrandIcon shows nothing for WHOOP until its file is added. Also look at the Strava card on Connected apps on a device: the Compatible with Strava logo is a wide wordmark in the place of the old square glyph.
- [ ] **Apple Health icon.** Once HealthKit is on the app ID, open https://developer.apple.com/health-fitness/works-with-apple-health/, accept the Developer Artwork License Agreement for Works with Apple Health, download the Apple Health icon from the HealthKit page of the Human Interface Guidelines (https://developer.apple.com/design/human-interface-guidelines/healthkit), put it in assets/brand/apple-health/ and record it in BRAND_ASSETS.md. BrandIcon shows nothing for Apple Health until its file is added.
- [ ] **Row 41 gym history logo size (round 468).** On a device, open Workouts > gym history with a session imported from Strava and check the Compatible with Strava logo (24 pt high) beside the "Powered by Strava" text: that it is readable, and no more prominent than the row's own text.
- [ ] **Row 31 nutrition.** Row 31 nutrition: failed first read with nothing stored shows 0 and No meals logged today. Isa to choose the ring, numbers and meals card (dashes?).
- [ ] **Row 39 Log weight (round 495).** On a device, open Profile > Goals and log a weight in kg, then switch the weight unit to lb in Preferences and log another. Each must show in the weigh-in history and the Your progress card in the chosen unit. A weight outside 30 to 300 kg (66 to 661 lb) must show the range message and not save.
- [ ] **Row 36 image sizes (round 498).** 18 onboarding images fail the size check in src/__tests__/onboardingAssets.test.ts (the @3x file is not exactly 1.5 times the @2x file): goal_build_muscle, goal_lose_weight, goal_eat_healthier, goal_track_nutrition, activity_sitting, activity_light, activity_moderate, activity_very_active, training_0, training_3_4, training_5_plus, cuisine_south_asian, cuisine_east_asian, cuisine_southeast_asian, cuisine_middle_eastern, cuisine_western, cuisine_african, cuisine_latin_american. They cannot be re-exported to pass: the @2x files keep a 2 px clear margin, which is 3 px at @3x, so an @3x file at exactly 1.5 times the size leaves 5 to 8 px clear on the trimmed side and fails the 2 px trim check in the same file. Choose one: (a) trim the @2x files to no margin and re-export both sizes, (b) allow a 3 px margin at @3x, or (c) allow a few pixels of difference in the size check. Also missing from the repo: the 20 original 1024 px files named in assets/onboarding/MANIFEST.json (only their URLs are there), and from assets/onboarding/_raw the untrimmed activity_very_active@2x.png, cuisine_mediterranean@2x.png and cuisine_mediterranean@3x.png (these three were never trimmed, so the shipped files are the untrimmed ones).
