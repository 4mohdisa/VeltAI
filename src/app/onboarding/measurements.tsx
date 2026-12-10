// Measurements — the only free-text step. Age, sex, height and weight are ALL
// required: they feed Mifflin–St Jeor directly, and the population medians that
// used to stand in for a skipped height/weight invented body data and presented
// the resulting calorie target as the user's own (decided 2026-08-08). Inputs
// display in the user's chosen unit but are stored canonically in cm / kg.
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { router, type Href } from 'expo-router';

import { OnbScaffold } from '@/components/onboarding/OnbScaffold';
import { Button, FieldShell, SegmentedField, TextField } from '@/components/forms';
import { Text } from '@/components/primitives/Text';
import { usePushOnce } from '@/lib/nav';
import { color, space } from '@/lib/design/tokens';
import { useSettingsStore } from '@/lib/settings/store';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import {
  BODY_WEIGHT_KG_MAX,
  BODY_WEIGHT_KG_MIN,
  BODY_WEIGHT_LB_MAX,
  BODY_WEIGHT_LB_MIN,
  isBodyWeightKg,
  parseDecimal,
  round1,
  weightTextToKg,
} from '@/lib/onboarding/bodyWeight';
import { INCH_TO_CM, LB_TO_KG } from '@/lib/units';
import type { Sex } from '@/lib/types';

type HeightUnit = 'cm' | 'ftin';
type WeightUnit = 'kg' | 'lb';

const SEX_OPTIONS = [
  { labelKey: 'onboarding.measurements.sexMale', value: 'male' },
  { labelKey: 'onboarding.measurements.sexFemale', value: 'female' },
  { labelKey: 'onboarding.measurements.sexOther', value: 'other' },
] as const satisfies readonly { labelKey: string; value: Sex }[];

// ASCII digits only, as a safe integer, or null. parseInt read "30abc" as 30 and
// Number reads "3e1" as 30; a 30 digit age would come back on remount as 1e+30.
const wholeNumber = (text: string): number | null => {
  const n = /^\d+$/.test(text.trim()) ? Number(text) : NaN;
  return Number.isSafeInteger(n) ? n : null;
};

// Blank passes (required is checked separately); anything typed must be a
// whole number from min to max.
const wholeInRange = (text: string, min: number, max: number): boolean => {
  if (text.trim() === '') return true;
  const n = wholeNumber(text);
  return n != null && n >= min && n <= max;
};

// The store keeps kg; the box shows the unit the user picked. Prefilling the
// kg digits into an lb box restated 154 lb as 69.9 lb on every remount.
const kgToText = (kg: number | null | undefined, unit: WeightUnit): string =>
  kg == null ? '' : String(unit === 'lb' ? round1(kg / LB_TO_KG) : kg);

// A cm height as whole feet and inches. Whole inches first: rounding what is left
// after the feet made 182 cm read 5 ft 12 in.
const cmToFtIn = (cm: number): { feet: string; inches: string } => {
  const totalIn = Math.round(cm / INCH_TO_CM);
  return { feet: String(Math.floor(totalIn / 12)), inches: String(totalIn % 12) };
};

export default function MeasurementsScreen() {
  const { t } = useTranslation();
  const setMeasurements = useOnboardingStore((s) => s.setMeasurements);
  const goal = useOnboardingStore((s) => s.goal);
  const showTarget = goal === 'lose' || goal === 'muscle';
  const { pushOnce } = usePushOnce();

  // Prefill once from the persisted store so back/forward preserves answers.
  const [ageText, setAgeText] = useState(() => {
    const a = useOnboardingStore.getState().age;
    return a != null ? String(a) : '';
  });
  const [sexValue, setSexValue] = useState<Sex | ''>(
    () => useOnboardingStore.getState().sex ?? '',
  );
  const [heightUnit, setHeightUnit] = useState<HeightUnit>(
    () => useOnboardingStore.getState().height_unit ?? 'cm',
  );
  const [heightCmText, setHeightCmText] = useState(() => {
    const h = useOnboardingStore.getState().height_cm;
    return h != null ? String(h) : '';
  });
  // The cm height the ft/in boxes were filled from: the stored one on open, or the
  // one typed before a switch to ft/in. While the boxes still say it, it is the
  // height, so showing 182 cm as 6 ft 0 in never rewrites it to 183.
  const [ftInSourceCm, setFtInSourceCm] = useState(() => useOnboardingStore.getState().height_cm ?? null);
  // The raw ft/in the user typed, restored verbatim. Recomputing them from cm
  // on remount changed the digits under the user (audit 2026-08-08). A height
  // stored with no ft/in text fills the boxes from its cm rather than opening blank.
  const [storedFtIn] = useState(() => {
    const { height_unit, height_cm, height_ft_text, height_in_text } = useOnboardingStore.getState();
    return height_unit === 'ftin' && height_cm != null && height_ft_text == null && height_in_text == null
      ? cmToFtIn(height_cm)
      : { feet: height_ft_text ?? '', inches: height_in_text ?? '' };
  });
  const [feetText, setFeetText] = useState(storedFtIn.feet);
  const [inchesText, setInchesText] = useState(storedFtIn.inches);
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(
    () => useOnboardingStore.getState().weight_unit ?? 'kg',
  );
  const [weightText, setWeightText] = useState(() => {
    const s = useOnboardingStore.getState();
    return kgToText(s.weight_kg, s.weight_unit ?? 'kg');
  });
  const [targetText, setTargetText] = useState(() => {
    const s = useOnboardingStore.getState();
    return kgToText(s.target_weight_kg, s.weight_unit ?? 'kg');
  });

  const heightToCm = (): number | null => {
    if (heightUnit === 'cm') {
      const n = parseDecimal(heightCmText);
      return n == null ? null : Math.round(n);
    }
    // A blank box is 0 (5 ft flat); feet or inches that are no whole number, or too
    // large to hold exactly, are no height rather than a number the user never typed.
    if (ftInSourceCm != null) {
      const shown = cmToFtIn(ftInSourceCm);
      if (shown.feet === feetText && shown.inches === inchesText) return ftInSourceCm;
    }
    const ft = feetText.trim() === '' ? 0 : wholeNumber(feetText);
    const inch = inchesText.trim() === '' ? 0 : wholeNumber(inchesText);
    if (ft == null || inch == null) return null;
    const total = ft * 12 + inch;
    return total > 0 ? Math.round(total * INCH_TO_CM) : null;
  };

  const toKg = (text: string): number | null => weightTextToKg(text, weightUnit);

  /**
   * Switching kg↔lb CONVERTS what is already typed.
   *
   * Pre-fix the text was left alone, so the same digits were silently
   * reinterpreted in the new unit: type 70 as kg, flip to lb, and the stored
   * weight became 31.8 kg — a number the user never entered, feeding straight
   * into BMR and the calorie target (audit 2026-08-08).
   *
   * Display keeps one decimal. That is a real (small) round-trip loss —
   * 70 kg → 154.3 lb → 70.0 kg holds, but odd values can settle ±0.1 kg —
   * which is far below the precision of any bathroom scale and vastly
   * preferable to reinterpreting the digits.
   */
  const changeWeightUnit = (next: WeightUnit) => {
    if (next === weightUnit) return;
    const convert = (text: string): string => {
      const n = parseDecimal(text);
      if (n == null) return text;
      // A value too large to convert keeps its digits; the weight range check refuses it.
      const converted = round1(next === 'lb' ? n / LB_TO_KG : n * LB_TO_KG);
      return Number.isFinite(converted) ? String(converted) : text;
    };
    setWeightText(convert(weightText));
    setTargetText(convert(targetText));
    setWeightUnit(next);
  };

  /** Same rule for height: cm↔ft/in carries the value across. */
  const changeHeightUnit = (next: HeightUnit) => {
    if (next === heightUnit) return;
    // The height as saved, in whole cm, so the boxes are filled from the same number
    // they are checked against: 153.5 cm filled as 5 ft 0 in read back as 152.
    const cm = heightToCm();
    if (next === 'ftin') {
      if (cm != null) {
        const shown = cmToFtIn(cm);
        setFeetText(shown.feet);
        setInchesText(shown.inches);
      }
      setFtInSourceCm(cm);
    } else if (cm != null) {
      setHeightCmText(String(cm));
    }
    setHeightUnit(next);
  };

  // Persist as the user types, not only on Continue. The store is written to
  // secure-store, so this is what makes a reload mid-form come back with the
  // answers still in the boxes — previously nothing was saved until Continue
  // succeeded, so anything typed and not submitted died with the reload
  // (audit 2026-08-08). Values are stored canonically (cm / kg); range errors
  // are surfaced separately, so a half-typed number persists rather than
  // being discarded. The canonical values are worked out here, in render, so
  // the effect depends on plain values rather than on the unit-aware helpers.
  const draftAge = wholeNumber(ageText);
  const draftHeightCm = heightToCm();
  const draftWeightKg = toKg(weightText);
  const draftTargetKg = showTarget ? toKg(targetText) : null;
  useEffect(() => {
    setMeasurements({
      age: draftAge,
      sex: sexValue === '' ? null : sexValue,
      height_cm: draftHeightCm,
      weight_kg: draftWeightKg,
      target_weight_kg: draftTargetKg,
      // Display state — never sent, only used to redraw the form as left.
      height_unit: heightUnit,
      weight_unit: weightUnit,
      height_ft_text: heightUnit === 'ftin' ? feetText : null,
      height_in_text: heightUnit === 'ftin' ? inchesText : null,
    });
  }, [setMeasurements, draftAge, sexValue, draftHeightCm, draftWeightKg, draftTargetKg, heightUnit, weightUnit, feetText, inchesText]);

  // `submitted` flips on the first Continue press. Before it, only fields the
  // user has actually filled in show errors (no shouting at an untouched
  // form); after it, REQUIRED-but-empty fields show their reason too.
  //
  // Continue is disabled until age, height and current weight are all valid
  // (decided 2026-12-07, over 2026-08-08). It is never silent: a line above it
  // names each of the three still blank, and one typed out of range says so
  // under its own box.
  const [submitted, setSubmitted] = useState(false);

  // Light range validation (inline, per-field). Optional fields only validate
  // when non-empty — but unparseable input must never silently become the
  // population default, so out-of-range/garbage blocks Continue.
  //
  // The band matches the SERVER exactly (13..120, backend/internal/goals):
  // a client stricter than the server silently refuses input the API accepts,
  // and a client looser than the server produces the 400 it is meant to
  // prevent.
  const ageError =
    ageText.trim() === ''
      ? submitted
        ? t('onboarding.measurements.ageRequired')
        : undefined
      : !wholeInRange(ageText, 13, 120)
        ? t('onboarding.measurements.ageRange', { min: 13, max: 120 })
        : undefined;

  const sexError = sexValue === '' && submitted ? t('onboarding.measurements.sexRequired') : undefined;

  const heightEmpty =
    heightUnit === 'cm' ? heightCmText.trim() === '' : feetText.trim() === '' && inchesText.trim() === '';
  const weightEmpty = weightText.trim() === '';

  // Feet (whole 3 to 8) and inches (whole 0 to 11) are checked on their own,
  // each under its own box; the overall 100 to 250 cm range stays under feet.
  // Feet are needed once inches are typed (both empty is heightRequired).
  const inchesError =
    heightUnit === 'ftin' && !wholeInRange(inchesText, 0, 11)
      ? t('onboarding.measurements.heightRangeIn', { min: 0, max: 11 })
      : undefined;
  const feetValid = heightUnit !== 'ftin' || (feetText.trim() !== '' && wholeInRange(feetText, 3, 8));

  const heightError = (() => {
    if (heightEmpty) return submitted ? t('onboarding.measurements.heightRequired') : undefined;
    if (heightUnit === 'cm') {
      if (heightCmText.trim() === '') return undefined;
      const n = parseDecimal(heightCmText);
      return n != null && n >= 100 && n <= 250
        ? undefined
        : t('onboarding.measurements.heightRangeCm', { min: 100, max: 250 });
    }
    if (!feetValid) return t('onboarding.measurements.heightRangeFt', { min: 3, max: 8 });
    if (inchesError) return undefined;
    return draftHeightCm != null && draftHeightCm >= 100 && draftHeightCm <= 250
      ? undefined
      : t('onboarding.measurements.heightRangeFt', { min: 3, max: 8 });
  })();

  // One rule for both body weights (current and target): required, and 30 to
  // 300 kg in the unit the user picked.
  const bodyWeightError = (text: string, kg: number | null, requiredKey: string) => {
    if (text.trim() === '') return submitted ? t(requiredKey) : undefined;
    return isBodyWeightKg(kg)
      ? undefined
      : weightUnit === 'kg'
        ? t('onboarding.measurements.weightRangeKg', { min: BODY_WEIGHT_KG_MIN, max: BODY_WEIGHT_KG_MAX })
        : t('onboarding.measurements.weightRangeLb', { min: BODY_WEIGHT_LB_MIN, max: BODY_WEIGHT_LB_MAX });
  };
  const weightError = bodyWeightError(weightText, draftWeightKg, 'onboarding.measurements.weightRequired');
  const targetEmpty = showTarget && targetText.trim() === '';
  const targetError = showTarget
    ? bodyWeightError(targetText, draftTargetKg, 'onboarding.measurements.targetRequired')
    : undefined;

  // Height and weight are REQUIRED as of 2026-08-08: they feed BMR directly,
  // and substituting a population median invented the user's body data.
  const ageEmpty = ageText.trim() === '';
  const stillBlank = [
    ageEmpty && t('onboarding.measurements.ageLabel'),
    heightEmpty && t('onboarding.measurements.heightLabel'),
    weightEmpty && t('onboarding.measurements.weightLabel'),
  ].filter((label) => label !== false);
  const waiting =
    ageEmpty || heightEmpty || weightEmpty || !!ageError || !!heightError || !!inchesError || !!weightError;
  const blocked = waiting || sexValue === '' || targetEmpty || !!targetError;

  const handleContinue = () => {
    // Sex and target weight still answer on the press: it marks the form
    // submitted, which renders the specific message under each one missing.
    if (blocked) {
      setSubmitted(true);
      return;
    }
    setMeasurements({
      age: draftAge,
      // Narrowed to a real Sex by the `blocked` guard above — the flow can no
      // longer reach here with an unanswered sex.
      sex: sexValue,
      height_cm: draftHeightCm,
      weight_kg: draftWeightKg,
      target_weight_kg: draftTargetKg,
    });
    // The units chosen here are the app's units too, so Preferences opens on them.
    const { setUnit } = useSettingsStore.getState();
    setUnit('weight', weightUnit);
    setUnit('height', heightUnit);
    pushOnce('/onboarding/body-type');
  };

  return (
    <OnbScaffold
      step={8}
      scroll
      // Signup sits below this step, and by now the user is signed in, so back
      // skips it and returns to preview instead of the provider buttons.
      onBack={() => router.dismissTo('/onboarding/preview' as Href)}
      title={t('onboarding.measurements.title')}
      subtitle={t('onboarding.measurements.subtitle')}
      footer={
        <View style={{ gap: space.sm }}>
          {stillBlank.length > 0 ? (
            <Text variant="footnote" color={color.secondaryLabel} style={{ textAlign: 'center' }}>
              {t('onboarding.measurements.continueNeeds', { fields: stillBlank.join(', ') })}
            </Text>
          ) : null}
          <Button title={t('onboarding.measurements.continue')} onPress={handleContinue} disabled={waiting} />
        </View>
      }
    >
      <View style={{ gap: space.xl }}>
        <TextField
          label={t('onboarding.measurements.ageLabel')}
          value={ageText}
          onChangeText={setAgeText}
          keyboardType="number-pad"
          placeholder={t('onboarding.measurements.agePlaceholder')}
          error={ageError}
        />

        <SegmentedField<Sex | ''>
          label={t('onboarding.measurements.sexLabel')}
          options={SEX_OPTIONS.map((o) => ({ label: t(o.labelKey), value: o.value }))}
          value={sexValue}
          onChange={setSexValue}
          error={sexError}
        />

        <View style={{ gap: space.sm }}>
          <SegmentedField<HeightUnit>
            label={t('onboarding.measurements.heightLabel')}
            options={[
              { label: t('onboarding.measurements.unitCm'), value: 'cm' },
              { label: t('onboarding.measurements.unitFtIn'), value: 'ftin' },
            ]}
            value={heightUnit}
            onChange={changeHeightUnit}
          />
          {heightUnit === 'cm' ? (
            <TextField
              value={heightCmText}
              onChangeText={setHeightCmText}
              keyboardType="decimal-pad"
              placeholder={t('onboarding.measurements.heightCmPlaceholder')}
              accessibilityLabel={t('onboarding.measurements.heightCmA11y')}
              error={heightError}
            />
          ) : (
            // With both boxes blank the required message is about the pair, so it
            // shows once under both; a range message stays under its own box.
            <FieldShell error={heightEmpty ? heightError : undefined}>
              <View style={{ flexDirection: 'row', gap: space.md }}>
                <View style={{ flex: 1 }}>
                  <TextField
                    value={feetText}
                    onChangeText={setFeetText}
                    keyboardType="number-pad"
                    placeholder={t('onboarding.measurements.heightFeetPlaceholder')}
                    accessibilityLabel={t('onboarding.measurements.heightFeetA11y')}
                    error={heightEmpty ? undefined : heightError}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <TextField
                    value={inchesText}
                    onChangeText={setInchesText}
                    keyboardType="number-pad"
                    placeholder={t('onboarding.measurements.heightInchesPlaceholder')}
                    accessibilityLabel={t('onboarding.measurements.heightInchesA11y')}
                    error={inchesError}
                  />
                </View>
              </View>
            </FieldShell>
          )}
        </View>

        <View style={{ gap: space.sm }}>
          <SegmentedField<WeightUnit>
            label={t('onboarding.measurements.weightLabel')}
            options={[
              { label: t('onboarding.measurements.unitKg'), value: 'kg' },
              { label: t('onboarding.measurements.unitLb'), value: 'lb' },
            ]}
            value={weightUnit}
            onChange={changeWeightUnit}
          />
          <TextField
            value={weightText}
            onChangeText={setWeightText}
            keyboardType="decimal-pad"
            placeholder={t(
              weightUnit === 'kg'
                ? 'onboarding.measurements.weightKgPlaceholder'
                : 'onboarding.measurements.weightLbPlaceholder',
            )}
            accessibilityLabel={t(
              weightUnit === 'kg' ? 'onboarding.measurements.weightKgA11y' : 'onboarding.measurements.weightLbA11y',
            )}
            error={weightError}
          />
        </View>

        {showTarget ? (
          <TextField
            label={t('onboarding.measurements.targetLabel', {
              unit: t(weightUnit === 'kg' ? 'onboarding.measurements.unitKg' : 'onboarding.measurements.unitLb'),
            })}
            value={targetText}
            onChangeText={setTargetText}
            error={targetError}
            keyboardType="decimal-pad"
            placeholder={t(
              weightUnit === 'kg'
                ? 'onboarding.measurements.targetKgPlaceholder'
                : 'onboarding.measurements.targetLbPlaceholder',
            )}
          />
        ) : null}
      </View>
    </OnbScaffold>
  );
}
