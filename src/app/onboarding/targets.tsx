// Targets — shows the derived calorie + macro plan (identical maths to the
// backend). Users can accept it or adjust the calorie target in a bottom sheet;
// the macros are split from that target (only the calorie target is persisted).
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { OnbScaffold } from '@/components/onboarding/OnbScaffold';
import { Button, TextField } from '@/components/forms';
import { Badge } from '@/components/display';
import { HealthDisclaimer } from '@/components/display/HealthDisclaimer';
import { BottomSheet } from '@/components/navigation/BottomSheet';
import { Text } from '@/components/primitives/Text';
import { calorieFloor, deriveTargets } from '@/lib/onboarding/deriveTargets';
import { CALORIE_TARGET_MAX, clampCalories } from '@/lib/settings/store';
import { formatNumber } from '@/lib/formatting';
import { usePushOnce } from '@/lib/nav';
import { color, space } from '@/lib/design/tokens';
import { useOnboardingStore } from '@/lib/stores/onboarding';

// ASCII digits only, as a safe integer, or null. parseInt read "2000abc" and
// "2000.9" as 2000.
const wholeNumber = (text: string): number | null => {
  const n = /^\d+$/.test(text.trim()) ? Number(text) : NaN;
  return Number.isSafeInteger(n) ? n : null;
};

export default function TargetsScreen() {
  const { t } = useTranslation();
  const age = useOnboardingStore((s) => s.age);
  const sex = useOnboardingStore((s) => s.sex);
  const heightCm = useOnboardingStore((s) => s.height_cm);
  const weightKg = useOnboardingStore((s) => s.weight_kg);
  const activity = useOnboardingStore((s) => s.activity_level);
  const goal = useOnboardingStore((s) => s.goal);
  const calorieTarget = useOnboardingStore((s) => s.calorie_target);
  const setCalorieTarget = useOnboardingStore((s) => s.setCalorieTarget);

  // Measurements (step 8) asks for all three, but a resumed or linked session can arrive
  // without them. Then there is no target to show (protein read 0 g), so the screen
  // asks for the missing one with the same wording the final setup check uses.
  const missingMeasurement =
    heightCm == null || heightCm <= 0
      ? t('onboarding.validation.heightMissing')
      : weightKg == null || weightKg <= 0
        ? t('onboarding.validation.weightMissing')
        : t('onboarding.validation.ageMissing');

  const macros = useMemo(
    () =>
      deriveTargets({
        // No substitution: without age, height or weight deriveTargets gives null.
        age: age ?? 0,
        sex: sex ?? 'other',
        height_cm: heightCm ?? 0,
        weight_kg: weightKg ?? 0,
        activity_level: activity ?? 'sedentary',
        goal: goal ?? 'track',
        calorie_target: calorieTarget,
      }),
    [age, sex, heightCm, weightKg, activity, goal, calorieTarget],
  );

  const [sheetOpen, setSheetOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [draftError, setDraftError] = useState<string | undefined>();
  const { pushOnce } = usePushOnce();

  // deriveTargets gives null without the measurements: no target to show.
  if (!macros) {
    return (
      <OnbScaffold
        step={10}
        title={t('onboarding.targets.title')}
        footer={<Button title={t('common.goBack')} onPress={() => pushOnce('/onboarding/measurements')} />}
      >
        <Text variant="body" color={color.secondaryLabel}>
          {missingMeasurement}
        </Text>
      </OnbScaffold>
    );
  }

  const openSheet = () => {
    setDraft(String(macros.calories));
    setDraftError(undefined);
    setSheetOpen(true);
  };

  const saveSheet = () => {
    // Calorie safety (1.4.1): manual adjustments stay inside the same band
    // the server enforces — never store a starvation-level target. The sex
    // comes from the ONBOARDING store: the profile store still holds its
    // default here, and the server floors this submission on the sex the
    // onboarding POST carries, so anything else 400s the whole flow.
    // A value outside the band is refused with the range, never silently
    // replaced by the floor or ceiling. Text that is no whole number saves
    // nothing and the box goes back to the shown target.
    const typed = wholeNumber(draft);
    if (typed == null) setDraft(String(macros.calories));
    if (typed == null || clampCalories(typed, sex ?? 'other') !== typed) {
      setDraftError(
        t('onboarding.targets.caloriesRange', {
          min: formatNumber(calorieFloor(sex ?? 'other')),
          max: formatNumber(CALORIE_TARGET_MAX),
        }),
      );
      return;
    }
    // Saving the shown target unchanged is no adjustment: stored, it stopped the
    // recommendation following a weight or goal corrected afterwards.
    if (typed !== macros.calories) setCalorieTarget(typed);
    setSheetOpen(false);
  };


  return (
    <OnbScaffold
      step={10}
      title={t('onboarding.targets.title')}
      footer={
        <View style={{ gap: space.md }}>
          <Button title={t('onboarding.targets.accept')} onPress={() => pushOnce('/onboarding/paywall')} />
          <Button title={t('onboarding.targets.adjust')} variant="secondary" onPress={openSheet} />
        </View>
      }
    >
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xl }}>
        <Text variant="statHero" color={color.label}>
          {t('labelScan.totalKcal', { kcal: formatNumber(macros.calories) })}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm }}>
          <Badge label={t('onboarding.targets.protein', { grams: macros.protein })} />
          <Badge label={t('onboarding.targets.carbs', { grams: macros.carbs })} />
          <Badge label={t('onboarding.targets.fat', { grams: macros.fat })} />
        </View>
        {/* Guideline 1.4.1 — computed health targets need a visible disclaimer. */}
        <HealthDisclaimer />
      </View>

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={t('onboarding.targets.sheetTitle')}
      >
        <Text variant="footnote" color={color.secondaryLabel}>
          {t('onboarding.targets.sheetNote')}
        </Text>
        <TextField
          label={t('onboarding.targets.caloriesLabel')}
          value={draft}
          onChangeText={(text) => {
            setDraft(text);
            setDraftError(undefined);
          }}
          error={draftError}
          keyboardType="number-pad"
        />
        <Button title={t('common.save')} onPress={saveSheet} />
      </BottomSheet>
    </OnbScaffold>
  );
}
