// E13 · Goals — custom calorie & macro targets
// "Recommended" (the onboarding-derived default) vs "Custom". When
// custom, the user owns calories + protein/carbs/fat, editable by grams OR by
// percentage split (the two stay in sync against the calorie target). Fibre is
// optional. A soft reconciliation hint shows when macros don't sum to calories —
// never a hard block. All values are stored canonical (kcal + grams); the energy
// unit only affects how calories are shown/entered.
import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { TextInput, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/navigation/Screen';
import { Card } from '@/components/display/Card';
import { WeighInHistory } from '@/components/domain/WeighInHistory';
import { ChartHeader, StatLine } from '@/components/display/DetailChart';
import { Skeleton } from '@/components/display';
import { EmptyState } from '@/components/display/EmptyState';
import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { Button } from '@/components/forms/Button';
import { FieldShell } from '@/components/forms/FieldShell';
import { SegmentedField } from '@/components/forms/SegmentedField';
import { TextField } from '@/components/forms/TextField';
import { Text } from '@/components/primitives/Text';
import { showToast } from '@/components/display/toastStore';
import { HealthDisclaimer } from '@/components/display/HealthDisclaimer';
import { color, layout, radius, space, surface, textStyle } from '@/lib/design/tokens';
import { useLargeText } from '@/lib/design/dynamicType';
import { CALORIE_TARGET_MAX, NO_GOALS, useSettingsStore, useUnitPreferences } from '@/lib/settings/store';
import { savePlan, useGoals, useUserProfile } from '@/lib/data';
import { dayMonth } from '@/lib/data/energyRange';
import { saveWeighIn } from '@/lib/data/weighIns';
import { useWeightProgress, type WeightProgress as WeightProgressRead } from '@/lib/data/weightProgress';
import { fromIso, isoDate } from '@/lib/date/localDate';
import { goalForDerivation, type PlanGoal } from '@/lib/goals/derive';
import {
  BODY_WEIGHT_KG_MAX,
  BODY_WEIGHT_KG_MIN,
  BODY_WEIGHT_LB_MAX,
  BODY_WEIGHT_LB_MIN,
  bodyWeightEntry,
} from '@/lib/onboarding/bodyWeight';
import { calorieFloor } from '@/lib/onboarding/deriveTargets';
import { formatNumber } from '@/lib/formatting';
import { usePushOnce } from '@/lib/nav';
import { queueSession, subscribe } from '@/lib/offline/queue';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { TRAINING_DAYS } from '@/components/onboarding/trainingDays';
import type { ActivityLevel } from '@/lib/types';
import { displayToKcal, formatDecimal, formatEnergy, kcalToDisplay, type WeightUnit } from '@/lib/units';

// Atwater factors (kcal per gram).
const KCAL_PER_G = { protein: 4, carbs: 4, fat: 9 } as const;
type MacroKey = keyof typeof KCAL_PER_G;

// Calories, macro grams, percent and fibre: ASCII digits only, as a safe integer, or null. Number read "3e1" as 30,
// "-40" clamped to 0, and a 30 digit value was saved and shown as 1e+30.
const wholeNumber = (text: string): number | null => {
  const n = /^\d+$/.test(text.trim()) ? Number(text) : NaN;
  return Number.isSafeInteger(n) ? n : null;
};

const PLAN_GOALS = [
  { value: 'lose', labelKey: 'goals.plan.goalOptions.lose' },
  { value: 'track', labelKey: 'goals.plan.goalOptions.track' },
  { value: 'eat_healthier', labelKey: 'goals.plan.goalEatHealthier' },
  { value: 'muscle', labelKey: 'goals.plan.goalOptions.muscle' },
] as const satisfies readonly { value: PlanGoal; labelKey: string }[];
const ACTIVITY_LEVELS = ['sedentary', 'light', 'moderate', 'very_active'] as const satisfies readonly ActivityLevel[];

/** The design's calorie figure is a borderless 126pt field; no token is a width. */
const FIGURE_WIDTH = 126;
/** Placeholder height for the targets card while the recommendation loads; no token is a card height. */
const TARGETS_CARD_H = 360;

/** The longest note a weigh-in keeps. */
const WEIGH_IN_NOTE_MAX_LENGTH = 140;

// Log weight: one number in the user's weight unit and an optional note, saved as today's
// body weight. Closed until asked for; a failed save keeps what was typed and offers Retry.
function LogWeight({ unit, session, onSaved }: { unit: WeightUnit; session: number; onSaved: () => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle');
  const [refusal, setRefusal] = useState<string>();
  // `status` disables Save only on the next render; a second press in the same moment would log the weight twice.
  const sending = useRef(false);

  const close = () => {
    setOpen(false);
    setText('');
    setNote('');
    setStatus('idle');
    setRefusal(undefined);
  };

  const save = async () => {
    if (sending.current) return;
    if (text.trim() === '') return setRefusal(t('onboarding.measurements.weightRequired'));
    const weight = bodyWeightEntry(text, unit);
    if (weight == null) {
      return setRefusal(
        unit === 'kg'
          ? t('onboarding.measurements.weightRangeKg', { min: BODY_WEIGHT_KG_MIN, max: BODY_WEIGHT_KG_MAX })
          : t('onboarding.measurements.weightRangeLb', { min: BODY_WEIGHT_LB_MIN, max: BODY_WEIGHT_LB_MAX }),
      );
    }
    sending.current = true;
    setStatus('saving');
    try {
      await saveWeighIn({ date: isoDate(), weight, unit, note });
      // A save that lands after the account changed is not this account's to confirm.
      if (queueSession() !== session) return;
      close();
      onSaved();
      showToast({ message: t('goals.logWeight.saved'), tone: 'success' });
    } catch {
      setStatus('error');
    } finally {
      sending.current = false;
    }
  };

  if (!open) return <Button title={t('goals.logWeight.action')} variant="secondary" onPress={() => setOpen(true)} />;

  return (
    <Card variant="elevated" style={{ gap: space.md }}>
      <TextField
        label={t('goals.logWeight.action')}
        value={text}
        onChangeText={(v) => {
          setText(v);
          setRefusal(undefined);
        }}
        error={refusal}
        editable={status !== 'saving'}
        keyboardType="decimal-pad"
        placeholder={t(unit === 'kg' ? 'onboarding.measurements.weightKgPlaceholder' : 'onboarding.measurements.weightLbPlaceholder')}
        accessibilityLabel={t(unit === 'kg' ? 'onboarding.measurements.weightKgA11y' : 'onboarding.measurements.weightLbA11y')}
      />
      <TextField
        label={t('goals.logWeight.noteLabel')}
        value={note}
        onChangeText={setNote}
        editable={status !== 'saving'}
        maxLength={WEIGH_IN_NOTE_MAX_LENGTH}
      />
      {status === 'error' ? <LoadFailedNotice message={t('goals.logWeight.failed')} onRetry={save} /> : null}
      <Button title={t('common.save')} loading={status === 'saving'} onPress={save} />
      <Button title={t('common.cancel')} variant="tertiary" disabled={status === 'saving'} onPress={close} />
    </Card>
  );
}

/** The weight trend's plot height and line width; no token is a chart height or a stroke. */
const TREND_H = 120;
const TREND_STROKE = 2;
/** The plot's own horizontal units; the line is stretched to the card's width. */
const TREND_W = 100;
const MS_PER_DAY = 86_400_000;

// Your progress: the logged weights, and Apple Health's when that is switched on, as
// the change from the first day to the latest over a line, one point per day, spaced
// by date. A trend needs two days; with fewer the section says how to get one. What was
// read stays through a read again; one that fails adds the failure and Retry above it,
// and a first read that fails still shows Health's own weights under that line.
function WeightProgress({ progress }: { progress: WeightProgressRead }) {
  const { t } = useTranslation();
  const { points, unit } = progress;
  const title = (
    <Text variant="label" color={color.secondaryLabel} accessibilityRole="header" style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
      {t('goals.progress.title')}
    </Text>
  );

  if (progress.status === 'loading') {
    return (
      <View style={{ gap: space.md }}>
        {title}
        <Skeleton height={TREND_H} rounded={radius.xl} />
      </View>
    );
  }
  const failed = progress.readFailed ? <LoadFailedNotice message={t('goals.progress.loadFailed')} onRetry={progress.refetch} /> : null;
  if (progress.status === 'error') {
    return (
      <View style={{ gap: space.md }}>
        {title}
        {failed}
      </View>
    );
  }
  if (progress.status === 'empty' || progress.change == null) {
    return (
      <View style={{ gap: space.md }}>
        {title}
        {failed}
        <Text variant="footnote" color={color.secondaryLabel}>
          {t(progress.count === 0 ? 'goals.progress.emptyNone' : 'goals.progress.emptyOne')}
        </Text>
      </View>
    );
  }

  const { first, latest: last, change } = progress;
  const amount = (weight: number) => formatDecimal(weight, weight % 1 ? 1 : 0);
  const shown = (weight: number) => `${amount(weight)} ${unit}`;
  const start = fromIso(first.date).getTime();
  // Whole days, rounded: a day with a daylight saving change is 23 or 25 hours long.
  const dayOf = (date: string) => Math.round((fromIso(date).getTime() - start) / MS_PER_DAY);
  const days = dayOf(last.date);
  const weights = points.map((p) => p.weight);
  const low = Math.min(...weights);
  const span = Math.max(...weights) - low;
  // The line keeps half its width clear of each edge; weights that are all equal run along the middle.
  const plotH = TREND_H - TREND_STROKE;
  const line = points
    .map((p) => `${(dayOf(p.date) / days) * TREND_W},${TREND_STROKE / 2 + (span === 0 ? plotH / 2 : (1 - (p.weight - low) / span) * plotH)}`)
    .join(' ');

  return (
    <View style={{ gap: space.md }}>
      {title}
      {failed}
      <Card variant="elevated" style={{ gap: space.md }}>
        <ChartHeader title={t('goals.progress.weight')} note={shown(last.weight)} />
        <StatLine
          value={`${change > 0 ? '+' : change < 0 ? '−' : ''}${amount(Math.abs(change))}`}
          unit={unit}
          sub={t('goals.progress.changeSince', { date: dayMonth(first.date) })}
        />
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={t('goals.progress.summary', {
            from: dayMonth(first.date),
            to: dayMonth(last.date),
            start: shown(first.weight),
            end: shown(last.weight),
          })}
        >
          <Svg width="100%" height={TREND_H} viewBox={`0 0 ${TREND_W} ${TREND_H}`} preserveAspectRatio="none">
            <Polyline
              points={line}
              fill="none"
              stroke={color.label}
              strokeWidth={TREND_STROKE}
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </Svg>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text variant="caption" color={color.tertiaryLabel}>
            {dayMonth(first.date)}
          </Text>
          <Text variant="caption" color={color.tertiaryLabel}>
            {dayMonth(last.date)}
          </Text>
        </View>
        {progress.includesHealth ? (
          <Text variant="caption" color={color.tertiaryLabel}>
            {t('goals.progress.fromHealth')}
          </Text>
        ) : null}
      </Card>
    </View>
  );
}

// What is typed belongs to the session it was typed in: a new one starts afresh, and an
// edit that ends after it is not saved.
export default function GoalsScreen() {
  const session = useSyncExternalStore(subscribe, queueSession);
  return <Goals key={session} session={session} />;
}

function Goals({ session }: { session: number }) {
  const { t } = useTranslation();
  const { pushOnce } = usePushOnce();
  const { energy: energyUnit, weight: weightUnit } = useUnitPreferences();
  const large = useLargeText(); // §7.2: stack grams/% fields at large text

  const goalMode = useSettingsStore((s) => s.goalMode);
  const setGoalMode = useSettingsStore((s) => s.setGoalMode);
  const customGoals = useSettingsStore((s) => s.customGoals);
  const customGoalsSet = useSettingsStore((s) => s.customGoalsSet);
  const calorieRaised = useSettingsStore((s) => s.calorieRaised);
  const setCustomGoals = useSettingsStore((s) => s.setCustomGoals);
  const resetGoalsToAi = useSettingsStore((s) => s.resetGoalsToAi);
  const splitBy = useSettingsStore((s) => s.macroSplitBy);
  const setSplitBy = useSettingsStore((s) => s.setMacroSplitBy);

  const isCustom = goalMode === 'custom';
  // In AI mode show the derived recommendation; in custom mode the user's values.
  const { data: aiRecommendation, isLoading, error, refetch } = useGoals();
  // The read only feeds the recommendation; custom targets are the user's own and stay editable.
  // Once a read has settled, a read again (Try again) keeps the held targets on screen.
  const [goalsSettled, setGoalsSettled] = useState(false);
  if (!goalsSettled && !isLoading) setGoalsSettled(true);
  const aiLoading = !isCustom && isLoading && (!goalsSettled || aiRecommendation == null);
  // No server row and no measurements: there is no recommendation to show, only the way to add them.
  const noRecommendation = !isCustom && aiRecommendation == null;
  // A failed read is not "no measurements": the notice above says it failed and offers Retry.
  const needsMeasurements = noRecommendation && !error;
  const goals = (isCustom ? customGoals : aiRecommendation) ?? NO_GOALS;

  // Goal and activity feed the recommended targets; savePlan recomputes and saves them.
  const profile = useUserProfile();
  const [savingPlan, setSavingPlan] = useState(false);
  // `savingPlan` disables both rows only on the next render. A second change in the same
  // moment would read the stored plan before the first lands and send its old value back.
  const sendingPlan = useRef(false);
  const changePlan = async (patch: Parameters<typeof savePlan>[0]) => {
    if (sendingPlan.current) return;
    sendingPlan.current = true;
    setSavingPlan(true);
    try {
      if (await savePlan(patch)) showToast({ message: t('goals.plan.saved'), tone: 'success' });
    } catch {
      showToast({ message: t('goals.plan.saveFailed'), tone: 'error' });
    } finally {
      sendingPlan.current = false;
      setSavingPlan(false);
    }
  };
  const planDisabled = isLoading || savingPlan;
  const weightProgress = useWeightProgress('all');

  // Training days have no backend field and no plan input: they stay in the
  // onboarding store, so a change never touches the activity level or targets.
  const trainingDays = useOnboardingStore((s) => s.training_days);
  const setTrainingDays = useOnboardingStore((s) => s.setTrainingDays);

  // Macro kcal sum (for the % view and the reconciliation hint).
  const macroKcal = useMemo(
    () => goals.protein * KCAL_PER_G.protein + goals.carbs * KCAL_PER_G.carbs + goals.fat * KCAL_PER_G.fat,
    [goals],
  );
  const reconciled = Math.abs(macroKcal - goals.calories) <= 10;

  // --- field commit helpers (parse display → canonical, write to store) ------
  // Draft-per-field: while a field is focused the raw string lives locally and
  // is parsed/committed only when editing ends — clearing a field no longer
  // snaps to '0', and the kJ round-trip can't rewrite digits under the caret.
  // Every field parses with wholeNumber, so empty, decimal or non-numeric text
  // commits nothing and the field falls back to the stored value. A commit that
  // refuses a number returns the reason: the typed text stays, with the reason
  // under it, until the next keystroke.
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [refusals, setRefusals] = useState<Record<string, string>>({});
  const draft = (key: string, storeValue: string, commit: (v: string) => string | void) => ({
    value: drafts[key] ?? storeValue,
    onChangeText: (v: string) => {
      setDrafts((d) => ({ ...d, [key]: v }));
      setRefusals(({ [key]: _cleared, ...rest }) => rest);
    },
    onEndEditing: (e: { nativeEvent: { text: string } }) => {
      const refusal = queueSession() === session ? commit(e.nativeEvent.text) : undefined;
      if (refusal) {
        setRefusals((r) => ({ ...r, [key]: refusal }));
        return;
      }
      setDrafts(({ [key]: _committed, ...rest }) => rest); // re-sync to the store value
    },
  });

  // Calorie safety (1.4.1): a target outside the store's band is refused with the
  // range, in the unit being typed, never silently moved to the floor. The band is
  // checked before rounding: a kJ figure just under the floor rounds up to it in kcal.
  const onCalories = (v: string) => {
    const typed = wholeNumber(v);
    if (typed == null) return;
    const calories = displayToKcal(typed, energyUnit);
    if (calories < calorieFloor(profile.sex) || calories > CALORIE_TARGET_MAX) {
      return t('goals.caloriesRange', {
        min: formatNumber(kcalToDisplay(calorieFloor(profile.sex), energyUnit)),
        max: formatNumber(kcalToDisplay(CALORIE_TARGET_MAX, energyUnit)),
        unit: energyUnit,
      });
    }
    setCustomGoals({ calories });
  };

  const onFibre = (v: string) => {
    const fibre = wholeNumber(v);
    if (fibre != null) setCustomGoals({ fibre });
  };

  const onMacroGrams = (key: MacroKey, v: string) => {
    const grams = wholeNumber(v);
    if (grams != null) setCustomGoals({ [key]: grams });
  };

  const onMacroPercent = (key: MacroKey, v: string) => {
    const typed = wholeNumber(v);
    if (typed == null) return;
    const pct = Math.min(100, typed);
    const grams = Math.round((pct / 100) * goals.calories / KCAL_PER_G[key]);
    setCustomGoals({ [key]: grams });
  };

  const percentOf = (key: MacroKey) =>
    goals.calories > 0 ? String(Math.round((goals[key] * KCAL_PER_G[key]) / goals.calories * 100)) : '0';

  const macroRows: { key: MacroKey; label: string }[] = [
    { key: 'protein', label: t('goals.protein') },
    { key: 'carbs', label: t('goals.carbs') },
    { key: 'fat', label: t('goals.fat') },
  ];

  return (
    <Screen variant="floating" eyebrow={t('goals.eyebrow')} title={t('goals.title')} showBack contentStyle={{ gap: space.xl }}>
      <SegmentedField
        variant="inset"
        compact
        label={t('goals.plan.goal')}
        value={goalForDerivation(profile.goal)}
        onChange={(v) => changePlan({ goal: v })}
        disabled={planDisabled}
        options={PLAN_GOALS.map((g) => ({ label: t(g.labelKey), value: g.value }))}
      />
      <SegmentedField
        variant="inset"
        compact
        label={t('goals.plan.activity')}
        value={profile.activityLevel}
        onChange={(v) => changePlan({ activityLevel: v })}
        disabled={planDisabled}
        options={ACTIVITY_LEVELS.map((value) => ({ label: t(`goals.plan.activityOptions.${value}`), value }))}
      />
      <SegmentedField
        variant="inset"
        compact
        label={t('goals.plan.trainingDays')}
        value={trainingDays}
        onChange={(v) => {
          setTrainingDays(v);
          showToast({ message: t('goals.plan.trainingDaysSaved'), tone: 'success' });
        }}
        options={TRAINING_DAYS.map((value) => ({ label: t(`goals.plan.trainingDaysOptions.${value}`), value }))}
      />
      <LogWeight unit={weightUnit} session={session} onSaved={weightProgress.refetch} />
      <WeightProgress progress={weightProgress} />
      <WeighInHistory progress={weightProgress} />
      <SegmentedField
        variant="inset"
        compact
        label={t('goals.mode')}
        value={goalMode}
        // Nothing to start from: your own targets would begin as zeros, a target made from blanks.
        disabled={noRecommendation}
        onChange={(v) => {
          // Your own targets start from the recommendation on screen, not a default profile's.
          // Numbers you already set are kept through a look at the recommendation and back.
          if (v === 'custom' && !isCustom && !customGoalsSet) resetGoalsToAi();
          setGoalMode(v as 'ai' | 'custom');
        }}
        options={[
          { label: t('goals.recommended'), value: 'ai' },
          { label: t('goals.custom'), value: 'custom' },
        ]}
      />
      <Text variant="footnote" color={color.secondaryLabel}>
        {t(isCustom ? 'goals.customHint' : 'goals.recommendedHint')}
      </Text>
      {isCustom && calorieRaised ? (
        <Text variant="footnote" color={color.secondaryLabel}>
          {t('goals.calorieRaised')}
        </Text>
      ) : null}

      {!isCustom && !isLoading && error ? <LoadFailedNotice message={t('goals.loadFailed')} onRetry={refetch} /> : null}

      {/* The design's targets card: ONE white card holding the calorie figure, a
          hairline, the split control and the macro rows. */}
      {aiLoading ? (
        <Skeleton height={TARGETS_CARD_H} rounded={radius.xl} />
      ) : needsMeasurements ? (
        <EmptyState
          icon="ruler"
          title={t('goals.needsMeasurements.title')}
          message={t('goals.needsMeasurements.message')}
          actionLabel={t('goals.needsMeasurements.action')}
          onAction={() => pushOnce('/onboarding/measurements')}
        />
      ) : noRecommendation ? null : (
        <Card variant="elevated" style={{ gap: space.lg }}>
          {/* The design's calorie control: a borderless stat-large figure typed into
              in place, with the energy unit as a suffix. Lume-set mode renders it
              read-only in the secondary colour rather than as a disabled box. */}
          <FieldShell error={refusals.calories}>
            {/* The design pairs the section label with a right-aligned edit hint that
                names why the figure is or isn't typeable. */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Text variant="label" color={color.secondaryLabel} style={{ flex: 1, textTransform: 'uppercase', letterSpacing: 1 }}>
                {t('goals.dailyCalories')}
              </Text>
              <Text variant="caption" color={color.tertiaryLabel}>
                {isCustom ? t('goals.tapToEdit') : t('goals.setByLume')}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
              <TextInput
                {...draft('calories', String(kcalToDisplay(goals.calories, energyUnit)), onCalories)}
                editable={isCustom}
                keyboardType="numeric"
                accessibilityLabel={`${t('goals.dailyCalories')}, ${energyUnit === 'kcal' ? t('goals.caloriesSpoken') : energyUnit}`}
                style={[
                  textStyle('statLarge'),
                  {
                    width: FIGURE_WIDTH,
                    padding: 0,
                    letterSpacing: -1,
                    color: isCustom ? color.label : color.secondaryLabel,
                  },
                ]}
              />
              <Text variant="callout" color={color.secondaryLabel}>
                {energyUnit}
              </Text>
            </View>
          </FieldShell>

          <View style={{ height: layout.hairline, backgroundColor: surface.divider }} />

          <SegmentedField
            variant="inset"
            compact
            label={t('goals.splitBy')}
            value={splitBy}
            onChange={(v) => setSplitBy(v as 'grams' | 'percent')}
            disabled={!isCustom}
            options={[
              { label: t('goals.grams'), value: 'grams' },
              { label: t('goals.percent'), value: 'percent' },
            ]}
          />

          <Text variant="label" color={color.secondaryLabel} style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
            {t('goals.macros')}
          </Text>

          {/* The design groups the macro rows at the card's inner gap. */}
          <View style={{ gap: space.md }}>
            {macroRows.map((m) => (
              <View key={m.key} style={{ flexDirection: large ? 'column' : 'row', gap: space.md, alignItems: large ? 'stretch' : 'flex-end' }}>
                <View style={{ flex: 1 }}>
                  <TextField
                    label={t('goals.gramsField', { label: m.label })}
                    accessibilityLabel={`${m.label}, g`}
                    {...draft(`${m.key}-g`, String(goals[m.key]), (v) => onMacroGrams(m.key, v))}
                    editable={isCustom && splitBy === 'grams'}
                    disabled={!isCustom || splitBy !== 'grams'}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <TextField
                    label={t('goals.percentField', { label: m.label })}
                    accessibilityLabel={`${m.label}, %`}
                    {...draft(`${m.key}-pct`, percentOf(m.key), (v) => onMacroPercent(m.key, v))}
                    editable={isCustom && splitBy === 'percent'}
                    disabled={!isCustom || splitBy !== 'percent'}
                    keyboardType="numeric"
                  />
                </View>
              </View>
            ))}
          </View>
        </Card>
      )}

      {noRecommendation ? null : (
        <TextField
          label={t('goals.fibre')}
          {...draft('fibre', String(goals.fibre), onFibre)}
          editable={isCustom}
          disabled={!isCustom}
          keyboardType="numeric"
        />
      )}

      {isCustom && !reconciled ? (
        <Text variant="footnote" color={color.secondaryLabel}>
          {t('goals.reconcileHint', {
            total: formatEnergy(macroKcal, energyUnit),
            target: formatEnergy(goals.calories, energyUnit),
          })}
        </Text>
      ) : null}

      <Button
        title={t('goals.resetToRecommended')}
        variant="secondary"
        icon="sparkles"
        disabled={!isCustom}
        onPress={() => {
          resetGoalsToAi();
          showToast({ message: t('goals.resetDone'), tone: 'success' });
        }}
      />

      {/* Guideline 1.4.1 — computed health targets need a visible disclaimer. */}
      <HealthDisclaimer />
    </Screen>
  );
}
