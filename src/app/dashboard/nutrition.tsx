// Macros detail — one of the four Summary detail views, all four built to the
// same layout: a coloured kicker over a large title, a hero card (the headline
// stat + a chart), a secondary card and a Breakdown list.
//
// This one has no 14-day hero: the hero shows today's calorie ring. The
// secondary is a real 7-day history (PHASE2_ROWS.md row 21) — useWeeklyMacros
// fetches each of the last 7 days' own food_logs rows and sums them client-side
// (the backend's /api/food/logs endpoint takes one exact date, not a range), so
// every day's stack is real data, not an invented column.
// Fibre is real where the source provided it (Open Food Facts / USDA / a typed
// label); items from a source without a fibre figure add nothing to the total.
//
// The layout chrome (kicker, stat line, plot, axis, Breakdown row) is shared
// with the other three detail routes: src/components/display/DetailChart.tsx.
import { useEffect, useRef, useState, type JSX } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/navigation/Screen';
import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { Card } from '@/components/display/Card';
import { CardHeaderRow } from '@/components/display/CardHeaderRow';
import {
  Axis,
  BreakdownRow,
  ChartHeader,
  KickerTitle,
  Plot,
  SEC_H,
  StatLine,
  type Col,
} from '@/components/display/DetailChart';
import { Skeleton } from '@/components/display/LoadingSkeleton';
import { HealthDisclaimer } from '@/components/display/HealthDisclaimer';
import { Icon } from '@/components/primitives/Icon';
import { Pressable } from '@/components/primitives/Pressable';
import { Text } from '@/components/primitives/Text';
import { DailyMacroRing } from '@/components/domain/DailyMacroRing';
import { categoryAccent, color, radius, space } from '@/lib/design/tokens';
import { formatNumber, formatRelativeDate } from '@/lib/formatting';
import { dayMonth, weekdayLetter } from '@/lib/data/energyRange';
import { fromIso } from '@/lib/date/localDate';
import { useFoodStore } from '@/lib/data/foodStore';
import { useLocalDay } from '@/lib/data/useLocalDay';
import { usePushOnce } from '@/lib/nav';
import { useUnitPreferences } from '@/lib/settings/store';
import { formatEnergy, kcalToDisplay } from '@/lib/units';
import { useDailyMacros, useFibreConsumed, useFoodLog, useWeeklyMacros } from '@/lib/data';
import { mealSlotName } from '@/lib/mealSlotName';

// ---------------------------------------------------------------------------
// Macro bindings
// ---------------------------------------------------------------------------

const pctOf = (consumed: number, target: number) => (target > 0 ? Math.round((consumed / target) * 100) : 0);

const MACRO_KEYS = ['protein', 'carbs', 'fat', 'fibre'] as const;

/** Each value as a whole percent of their total, summing to 100 (largest remainder): every
 *  share is rounded down, then the points left over go to the largest remainders, the
 *  earliest first on a tie. All zeros when there is no total. */
function sharesOf100(values: readonly number[]): number[] {
  const total = values.reduce((sum, v) => sum + v, 0);
  if (total <= 0) return values.map(() => 0);
  const exact = values.map((v) => (v / total) * 100);
  const shares = exact.map(Math.floor);
  const left = 100 - shares.reduce((sum, share) => sum + share, 0);
  exact
    .map((share, i) => ({ i, rest: share - shares[i] }))
    .sort((a, b) => b.rest - a.rest)
    .slice(0, left)
    .forEach(({ i }) => {
      shares[i] += 1;
    });
  return shares;
}

/** The design's chart right gutter and scale value label box. */
const CHART_GUTTER_W = 44;
const SCALE_LABEL_W = 40;
/** The design's macro bar corners, column gap and axis label line height (Summary bundle :307, :313-315). */
const MACRO_BAR_RADIUS_TOP = 5;
const MACRO_BAR_RADIUS_BOTTOM = 2;
const MACRO_BAR_GAP = 3;
const MACRO_AXIS_LINE_HEIGHT = 15;

export default function NutritionDetailScreen(): JSX.Element {
  const { t } = useTranslation();
  const { pushOnce } = usePushOnce();
  const energyUnit = useUnitPreferences().energy;
  const today = useLocalDay();
  const followToday = useFoodStore((s) => s.followToday);
  useEffect(followToday, [followToday, today]);
  const macros = useDailyMacros();
  const { data: meals, isLoading: loading, error: loadError, refetch } = useFoodLog();
  const week = useWeeklyMacros();
  // The week always holds seven days, zeros until read: a read again over a settled week keeps it on screen.
  const [weekSettled, setWeekSettled] = useState(false);
  if (!weekSettled && !week.isLoading) setWeekSettled(true);
  // The week ends on today, so a new day is a new week to read.
  const { refetch: refetchWeek } = week;
  const weekReadOn = useRef(today);
  useEffect(() => {
    if (weekReadOn.current === today) return;
    weekReadOn.current = today;
    refetchWeek();
  }, [today, refetchWeek]);
  const fibreConsumed = useFibreConsumed();
  // The first read is still running with nothing stored: no number is known yet.
  const pending = loading && meals.length === 0;
  // Nothing stored and no read landed: running or failed, the day's numbers are unknown, not 0.
  const unread = meals.length === 0 && (loading || loadError != null);
  const cal = macros.calories;
  const remaining = formatEnergy(Math.max(0, cal.target - cal.consumed), energyUnit);

  const rows = [
    { key: 'protein', label: t('nutrition.protein'), tint: categoryAccent.protein, data: macros.protein },
    { key: 'carbs', label: t('nutrition.carbs'), tint: categoryAccent.carbs, data: macros.carbs },
    { key: 'fat', label: t('nutrition.fat'), tint: categoryAccent.fat, data: macros.fat },
    { key: 'fibre', label: t('nutrition.fibre'), tint: categoryAccent.fibre, data: macros.fibre },
  ].map((r) => ({
    ...r,
    pct: pctOf(r.data.consumed, r.data.target),
    // Fibre no logged food carries is unknown, not 0 g.
    known: !unread && (r.key !== 'fibre' || fibreConsumed != null),
  }));

  // The last 7 days, stacked by macro (protein/carbs/fat/fibre), each day's
  // own bar scaled against the week's own largest day — same scaling pattern
  // as dashboard/week.tsx's heroScale/secScale, so no day is ever clipped.
  const weekScale = Math.max(1, ...week.data.map((d) => d.protein + d.carbs + d.fat + d.fibre)) * 1.1;
  const weekCols: Col[] = week.data.map((d) => {
    let stacked = 0;
    const bars = (
      [
        { v: d.protein, tint: categoryAccent.protein },
        { v: d.carbs, tint: categoryAccent.carbs },
        { v: d.fat, tint: categoryAccent.fat },
        { v: d.fibre, tint: categoryAccent.fibre },
      ] as const
    ).map(({ v, tint }) => {
      const h = (v / weekScale) * SEC_H;
      const bar = { h, bottom: stacked, tint };
      stacked += h;
      return bar;
    });
    return { key: d.date, bars };
  });

  // The footnote under the week chart: each macro's share of the grams its bars show, the four
  // summing to 100. A week with nothing logged, or unread, has no share; fibre no logged food
  // carries is unknown, not 0%.
  const weekGrams = Object.fromEntries(MACRO_KEYS.map((key) => [key, week.data.reduce((sum, d) => sum + d[key], 0)]));
  const weekGramsTotal = MACRO_KEYS.reduce((sum, key) => sum + weekGrams[key], 0);
  const weekPercents = sharesOf100(MACRO_KEYS.map((key) => weekGrams[key]));
  const weekShares = Object.fromEntries(
    MACRO_KEYS.map((key, i) => [
      key,
      weekGramsTotal > 0 && (key !== 'fibre' || weekGrams.fibre > 0)
        ? t('nutrition.percentValue', { value: weekPercents[i] })
        : '—',
    ]),
  );

  return (
    <Screen variant="floating" detail showBack contentStyle={{ gap: space.lg }}>
      <KickerTitle kicker={t('nutrition.title')} title={t('nutrition.macrosTitle')} tint={categoryAccent.protein} />

      {/* Gone while Retry reads, so a second failure is seen to come back and Retry cannot run twice. */}
      {!loading && loadError ? <LoadFailedNotice message={t('nutrition.loadFailed')} onRetry={refetch} /> : null}

      {/* Hero — the day's calories against the goal. */}
      <Card variant="elevated">
        <View style={{ gap: space.lg }}>
          <StatLine
            value={unread ? '—' : formatNumber(kcalToDisplay(cal.consumed, energyUnit))}
            unit={`${energyUnit} ${t('nutrition.fromFood')}`}
            sub={t('nutrition.remainingToday')}
            tight
          />
          <View style={{ gap: space.sm }}>
            <ChartHeader title={t('nutrition.caloriesToday')} note={formatRelativeDate(fromIso(today))} hero />
            {pending ? (
              <Skeleton height={SEC_H} rounded={radius.xl} />
            ) : unread ? null : (
              <View
                accessible
                accessibilityLabel={t('nutrition.caloriesTodayLabel', { consumed: formatEnergy(cal.consumed, energyUnit), target: formatEnergy(cal.target, energyUnit), remaining })}
                style={{ alignItems: 'center' }}
              >
                <DailyMacroRing consumed={cal.consumed} target={cal.target} energyUnit={energyUnit} />
              </View>
            )}
          </View>
        </View>
      </Card>

      {/* Secondary — the last 7 days, each day's macros stacked. */}
      <Card variant="elevated">
        <View style={{ gap: space.lg }}>
          <ChartHeader title={t('nutrition.weekGramsTitle')} note={t('dashboard.lastDays', { count: week.data.length })} />
          {/* A failed week has no chart to keep, so its Retry reads under the skeleton too. */}
          {week.isLoading && (!weekSettled || week.error) ? (
            <Skeleton height={SEC_H} rounded={radius.xl} />
          ) : (
            <>
              {week.error ? (
                <LoadFailedNotice message={t('dashboard.weekMacrosLoadFailed')} onRetry={week.refetch} />
              ) : (
                <View style={{ gap: space.sm }}>
                  <Plot
                    cols={weekCols}
                    height={SEC_H}
                    ceiling={`${formatNumber(weekScale)}${t('nutrition.gramsShort')}`}
                    floor="0"
                    gridInset
                    gutterWidth={CHART_GUTTER_W}
                    scaleLabelWidth={SCALE_LABEL_W}
                    barRadius={{ top: MACRO_BAR_RADIUS_TOP, bottom: MACRO_BAR_RADIUS_BOTTOM }}
                    gap={MACRO_BAR_GAP}
                    growIn
                    summary={t('nutrition.weekMacrosSummary', {
                      from: dayMonth(week.data[0].date),
                      to: dayMonth(week.data[week.data.length - 1].date),
                    })}
                  />
                  <Axis
                    labels={week.data.map((d) => weekdayLetter(d.date))}
                    gutterWidth={CHART_GUTTER_W}
                    gap={MACRO_BAR_GAP}
                    labelColor={color.secondaryLabel}
                    labelLineHeight={MACRO_AXIS_LINE_HEIGHT}
                    labelFillsColumn
                  />
                </View>
              )}
              <Text variant="footnote" color={color.secondaryLabel}>
                {t('nutrition.macroPercentFootnote', weekShares)}
              </Text>
            </>
          )}
        </View>
      </Card>

      {/* Breakdown — grams eaten against each daily target. */}
      <Card variant="elevated">
        <View style={{ gap: space.lg }}>
          <Text variant="bodyMedium" color={color.label} accessibilityRole="header">
            {t('nutrition.breakdown')}
          </Text>
          {rows.map((r) => (
            <BreakdownRow
              key={r.key}
              tint={r.tint}
              label={r.label}
              sub={r.known ? t('nutrition.percentOfTargetShort', { percent: r.pct }) : undefined}
              value={r.known ? formatNumber(r.data.consumed) : '—'}
              unit={t('nutrition.ofTargetGrams', { target: formatNumber(r.data.target) })}
              fraction={r.known && r.data.target > 0 ? r.data.consumed / r.data.target : 0}
            />
          ))}
        </View>
      </Card>

      {/* Meal breakdown — the design keeps the list's title inside its card. */}
      <Card variant="elevated" padded={false}>
        <View style={{ paddingHorizontal: space.xl, paddingTop: space.xl, paddingBottom: space.md }}>
          <CardHeaderRow title={t('nutrition.mealsToday')} icon="fork.knife" tint={categoryAccent.positive} />
        </View>
        {pending ? (
          <View style={{ paddingHorizontal: space.xl, paddingBottom: space.xl }}>
            <Skeleton height={SEC_H} rounded={radius.xl} />
          </View>
        ) : meals.length === 0 && !unread ? (
          <View style={{ paddingHorizontal: space.xl, paddingBottom: space.xl }}>
            <Text variant="callout" color={color.secondaryLabel}>
              {t('nutrition.noMealsToday')}
            </Text>
          </View>
        ) : null}
        {meals.map((meal, i) => (
          <Pressable
            key={meal.id}
            haptic={false}
            minTapTarget={false}
            accessibilityLabel={`${mealSlotName(t, meal.slot)}, ${formatEnergy(meal.calories, energyUnit)}`}
            // The per-meal detail route is gone (architecture item 4): a meal's
            // rows live on the food tab, and each one opens the shared detail sheet.
            onPress={() => pushOnce('/(tabs)/food')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              paddingHorizontal: space.xl,
              paddingVertical: space.lg,
              borderTopWidth: i === 0 ? 0 : 1,
              borderTopColor: color.light1,
            }}
          >
            <View style={{ flex: 1, gap: space.xs }}>
              <Text variant="bodyBold" color={color.label}>
                {mealSlotName(t, meal.slot)}
              </Text>
              <Text variant="footnote" color={color.secondaryLabel}>
                {t('nutrition.mealLine', { time: meal.time, energy: formatEnergy(meal.calories, energyUnit) })}
              </Text>
            </View>
            <Icon name="chevron-forward" size={18} color={color.tertiaryLabel} />
          </Pressable>
        ))}
      </Card>

      <Text variant="footnote" color={color.tertiaryLabel} style={{ paddingHorizontal: space.xs }}>
        {t('nutrition.targetsScale', { goal: formatEnergy(cal.target, energyUnit) })}
      </Text>

      <HealthDisclaimer />
    </Screen>
  );
}
