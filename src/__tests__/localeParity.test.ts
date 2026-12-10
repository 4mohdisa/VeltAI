/// <reference types="jest" />
// Row 29, i18n parity: en, es and fr carry the same keys, the same {{name}}
// placeholders per key, and only _one/_other plural pairs.
import en from '@/lib/i18n/locales/en.json';
import es from '@/lib/i18n/locales/es.json';
import fr from '@/lib/i18n/locales/fr.json';

type Flat = Map<string, string>;

function flatten(node: unknown, prefix = '', out: Flat = new Map()): Flat {
  if (node !== null && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) flatten(v, prefix ? `${prefix}.${k}` : k, out);
  } else {
    out.set(prefix, String(node));
  }
  return out;
}

const LOCALES: Record<string, Flat> = { en: flatten(en), es: flatten(es), fr: flatten(fr) };
const base = LOCALES.en;
const others = Object.entries(LOCALES).filter(([lang]) => lang !== 'en');

// English only, per Isa override 25 Nov: es and fr fall back to en for these.
const ENGLISH_ONLY = new Set([
  // The line above a disabled Continue on onboarding measurements, naming the blank fields.
  'onboarding.measurements.continueNeeds',
  // The notice when a legal page cannot open in the browser (src/lib/legal.ts).
  'legal.openFailed',
  // The in-app Privacy Policy (src/app/legal/privacy.tsx), English only until legal review.
  ...flatten(en.legal.privacy, 'legal.privacy').keys(),
  // The in-app Terms of Service (src/app/legal/terms.tsx), English only until legal review.
  // Its health disclaimer stays translated.
  'legal.terms.title',
  'legal.terms.intro',
  'legal.terms.awaiting',
  ...flatten(en.legal.terms.sections, 'legal.terms.sections').keys(),
  // The paywall subscription terms (src/app/onboarding/paywall.tsx), English only until legal review.
  ...flatten(en.onboarding.paywall.terms, 'onboarding.paywall.terms').keys(),
  // The This week intake chart title and spoken summary in kJ (src/app/dashboard/week.tsx).
  'dashboard.kilojoulesEaten',
  'dashboard.weekKilojoulesEatenSummary_one',
  'dashboard.weekKilojoulesEatenSummary_other',
  // Food search over the rate limit (src/lib/food/searchError.ts).
  'food.empty.searchRateLimited',
  // The feature feedback chip (src/components/feedback/FeatureFeedbackChip.tsx).
  ...flatten(en.feedback.chip, 'feedback.chip').keys(),
  // The feature rating and My feedback sections (src/app/profile/feedback.tsx).
  ...flatten(en.feedback.rating, 'feedback.rating').keys(),
  ...flatten(en.feedback.features, 'feedback.features').keys(),
  ...flatten(en.feedback.mine, 'feedback.mine').keys(),
  // The "Ask me for feedback" switch on Help and feedback.
  'feedback.askForFeedback',
  'feedback.askForFeedbackHelper',
  'feedback.dontAskTitle',
  // The BodyFigure image labels (src/components/body/BodyFigure.tsx).
  'onboarding.bodyType.figureLabel',
  'onboarding.bodyType.figureLabelBack',
  // English only for now: es and fr text waits for Isa.
  'settings.appleHealthHint',
  'profile.integrations.appleHealthBlurb',
  'profile.integrations.appleHealthUnavailable',
  'profile.integrations.connectWithStrava',
  'gymHistory.poweredByStrava',
  'aiQuery.consentNeeded',
  'gymSession.removeSet',
  'gymSession.noSets',
  'gymSession.nothingTicked',
  'gymSession.durationRequired',
  'gymSession.refused',
  'offlineQueue.notPersisted',
  'offlineQueue.discarded_one',
  'offlineQueue.discarded_other',
  'gymSession.alreadyLoggedTitle',
  'gymSession.alreadyLoggedBody',
  'gymSession.saveAnyway',
  'aiQuery.notEnoughData',
  'onboarding.measurements.targetRequired',
  // The official brand marks' wording (src/components/display/BrandIcon.tsx), never translated.
  'brand.compatibleWithStrava',
  // Log weight on the Goals screen (src/app/profile/goals.tsx).
  ...flatten(en.goals.logWeight, 'goals.logWeight').keys(),
  // The weigh-in history on the Goals screen (src/components/domain/WeighInHistory.tsx).
  ...flatten(en.goals.weighIns, 'goals.weighIns').keys(),
  // Your progress on the Goals screen (src/app/profile/goals.tsx).
  ...flatten(en.goals.progress, 'goals.progress').keys(),
  'onboarding.targets.caloriesRange',
  'goals.caloriesRange',
  'goals.calorieRaised',
  'onboarding.measurements.heightRangeIn',
  'labelScan.amountTooLarge',
  'labelScan.amountNegative',
  'labelScan.amountNotNumber',
  'labelScan.servingSizeNeeded',
  'gym.freeze.failed',
  'savedMeals.logName',
  'profile.integrations.syncTimeUnknown',
  'subscription.period.day_one',
  'subscription.period.day_other',
  'subscription.period.week_one',
  'subscription.period.week_other',
  'subscription.period.month_one',
  'subscription.period.month_other',
  'subscription.period.year_one',
  'subscription.period.year_other',
  'subscription.period.oneTime',
  'onboarding.paywall.subscribe',
  'onboarding.paywall.startTrial',
  'onboarding.paywall.packageLabel',
  'onboarding.paywall.trialLine',
  'subscription.billingProblem.message',
  'subscription.billingProblem.manage',
  'subscription.billingProblem.tryAgain',
  'subscription.billingProblem.tryAgainFailed',
  'settings.accountDetails.loadFailed',
  'settings.accountDetails.nameMax',
  'subscription.expired.badge',
  'subscription.expired.body',
  'subscription.expired.resubscribe',
  'subscription.winback.title',
  'subscription.winback.body',
  'subscription.winback.price',
  'subscription.winback.notNow',
  'subscription.leaving.title',
  'notifications.priming.title',
  'notifications.priming.body',
  'notifications.priming.turnOn',
  'notifications.priming.notNow',
  'notifications.meal_reminder.title',
  'notifications.meal_reminder.label',
  'notifications.workout_reminder.title',
  'notifications.workout_reminder.label',
  'notifications.streak_at_risk.title',
  'notifications.streak_at_risk.label',
  'notifications.weekly_summary.title',
  'notifications.weekly_summary.label',
  'notifications.promotional.title',
  'notifications.promotional.label',
  'notifications.quietHours.label',
  'notifications.quietHours.value',
  'notifications.quietHours.start',
  'notifications.quietHours.end',
  'notifications.quietHours.sameTime',
  'common.decrease',
  'common.increase',
  'subscription.leaving.settingsRow',
  'subscription.leaving.usageTitle',
  'subscription.leaving.meals',
  'subscription.leaving.workouts',
  'subscription.leaving.streak',
  'subscription.leaving.emptyTitle',
  'subscription.leaving.emptyBody',
  'subscription.leaving.tryAgain',
  'subscription.leaving.reasonLabel',
  'subscription.leaving.reasons.too_expensive',
  'subscription.leaving.reasons.not_using',
  'subscription.leaving.reasons.missing_feature',
  'subscription.leaving.reasons.found_other',
  'subscription.leaving.reasons.not_working',
  'subscription.leaving.reasons.other',
  'subscription.leaving.send',
  'subscription.leaving.sent',
  'subscription.leaving.sendFailed',
  'subscription.leaving.keepPlan',
  'settings.privacyDetails.aiAllow',
  'settings.privacyDetails.aiChecking',
  'settings.privacyDetails.aiLoadFailed',
  'settings.privacyDetails.aiConsentedOn',
  'settings.privacyDetails.dataTitle',
  'aiConsent.screen.eyebrow',
  'aiConsent.screen.title',
  'aiConsent.screen.whatTitle',
  'aiConsent.screen.what',
  'aiConsent.screen.whoTitle',
  'aiConsent.screen.who',
  'aiConsent.screen.whyTitle',
  'aiConsent.screen.why',
  'aiConsent.screen.withdraw',
  'aiConsent.screen.accept',
  'aiConsent.screen.decline',
  'aiConsent.screen.error',
  'onboarding.paywall.refusal.trial_ended',
  'onboarding.paywall.refusal.expired',
  'onboarding.paywall.refusal.billing_failed',
  'onboarding.paywall.refusal.cancelled_ended',
  'onboarding.paywall.refusal.refunded',
  'onboarding.paywall.refusal.not_subscribed',
  'settings.deleteAccountDetails.confirmWord',
  'settings.deleteAccountDetails.continue',
  'settings.deleteAccountDetails.understandContinue',
  'settings.deleteAccountDetails.confirmButton',
  'settings.deleteAccountDetails.sureTitle',
  'settings.deleteAccountDetails.sureBody',
  'settings.deleteAccountDetails.whatTitle',
  'settings.deleteAccountDetails.data.identity',
  'settings.deleteAccountDetails.data.profile',
  'settings.deleteAccountDetails.data.gym',
  'settings.deleteAccountDetails.data.food',
  'settings.deleteAccountDetails.data.ai',
  'settings.deleteAccountDetails.data.integrations',
  'settings.deleteAccountDetails.subscriptionNote',
  'settings.deleteAccountDetails.typeToConfirm',
  'settings.deleteAccountDetails.confirmLabel',
  'settings.deleteAccountDetails.deleted',
  'settings.deleteAccountDetails.failed',
  'onboarding.trainingDays.title',
  'onboarding.trainingDays.options.days_0',
  'onboarding.trainingDays.options.days_1_2',
  'onboarding.trainingDays.options.days_3_4',
  'onboarding.trainingDays.options.days_5_plus',
  'goals.plan.goal',
  'goals.plan.activity',
  'goals.plan.activityOptions.sedentary',
  'goals.plan.activityOptions.light',
  'goals.plan.activityOptions.moderate',
  'goals.plan.activityOptions.very_active',
  'goals.plan.saved',
  'goals.plan.saveFailed',
  // English only build
  'goals.plan.trainingDaysSaved',
  'preferences.food.title',
  'preferences.food.dietary',
  'preferences.food.cuisines',
  'preferences.food.notSet',
  'preferences.food.loading',
  'preferences.food.loadFailed',
  'preferences.food.saved',
  'preferences.food.saveFailed',
  'onboarding.paywall.notConfirmed',
  // Fix 18: the streak screen's 0-freezes reason.
  'gymStreak.noFreezes',
  // Fix 18 follow-up: the freeze sheet's 0-freezes headline.
  'gym.freeze.noneLeft',
  // Fix 22: the Week detail's tapped-day readout.
  'dashboard.weekPickedNet',
  'dashboard.weekPickedNoNet',
  // Fix 23: the Macros detail's 7-day chart title.
  'nutrition.weekGramsTitle',
  // The freeze sheet's singular confirm ("1 freeze", not "1 freezes").
  'gym.freeze.confirm_one',
  // The notification settings save error (src/components/domain/NotificationSettingsList.tsx).
  'notifications.saveFailed',
  // The AI consent withdrawal the device did not save (src/app/profile/privacy.tsx).
  'settings.privacyDetails.aiTurnOffNotSaved',
  // The display name save error (src/app/profile/account.tsx).
  'settings.accountDetails.nameNotSaved',
  // The Gym session weight pad caption in the set's unit (src/app/gym/session.tsx).
  'gymSession.padWeightUnit',
  // Why the freeze sheet's Done is off when the last workout was not yesterday (src/app/gym/freeze.tsx).
  'gym.freeze.notYesterday',
  // Why the food detail sheet's add is off when the food has no energy figure (src/app/food/detail.tsx).
  'food.energyUnknownHint',
  // Why the Food tab's one-tap add logs nothing for a search hit missing a macro (src/app/(tabs)/food.tsx).
  'food.macrosUnknownHint',
  // Why the custom food Save is off while calories, or protein, carbs or fat, is blank (src/app/food/custom-food.tsx).
  'customFood.caloriesNeeded',
  'customFood.macrosNeeded',
  // Why the label scan Save is off while calories, protein, carbs or fat is blank (src/app/food/label-scan.tsx).
  'labelScan.figuresNeeded',
  // The spoken label for a streak not read yet (src/components/domain/StreakCounter.tsx).
  'gym.streakUnavailable',
]);

const placeholders = (s: string) => [...new Set([...s.matchAll(/{{\s*(\w+)\s*}}/g)].map((m) => m[1]))].sort();

test('every locale has exactly the keys en has', () => {
  const missing: Record<string, { missingHere: string[]; missingInEn: string[] }> = {};
  for (const [lang, flat] of others) {
    const missingHere = [...base.keys()].filter((k) => !flat.has(k) && !ENGLISH_ONLY.has(k));
    const missingInEn = [...flat.keys()].filter((k) => !base.has(k));
    if (missingHere.length || missingInEn.length) missing[lang] = { missingHere, missingInEn };
  }
  expect(missing).toEqual({});
});

test('every key has the same placeholders in every locale', () => {
  const mismatched: Record<string, Record<string, string[]>> = {};
  for (const [key, value] of base) {
    const want = placeholders(value).join(',');
    for (const [lang, flat] of others) {
      const got = flat.get(key);
      if (got !== undefined && placeholders(got).join(',') !== want) {
        mismatched[key] = { ...mismatched[key], en: placeholders(value), [lang]: placeholders(got) };
      }
    }
  }
  expect(mismatched).toEqual({});
});

test('plurals are _one/_other pairs only', () => {
  const problems: Record<string, string[]> = {};
  for (const [lang, flat] of Object.entries(LOCALES)) {
    const bad = [...flat.keys()].filter(
      (k) =>
        /_(zero|two|few|many)$/.test(k) ||
        (k.endsWith('_one') && !flat.has(`${k.slice(0, -'_one'.length)}_other`)),
    );
    if (bad.length) problems[lang] = bad;
  }
  expect(problems).toEqual({});
});
