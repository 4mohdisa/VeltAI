// Training detail — one of the four Summary detail views, all four built to the
// same layout: a coloured kicker over a large title, a hero card (the headline
// stat + a 14-day chart), a secondary card (this week) and a Breakdown list.
//
// Data: GET /api/gym/sessions?from&to for what was logged (dates, names,
// durations) and GET /api/energy-balance/week for the day-level training energy
// (EnergyBalance.calories_out_exercise). Two figures the design shows are NOT
// built: a weekly session target (nothing asks for one) and per-session
// calories (GymSession carries none, and estimating them client-side would be
// inventing the user's own numbers).
//
// A day with sessions but no recorded duration is a GAP, not a zero-minute day.
//
// The layout chrome (kicker, stat line, plot, axis, Breakdown row) is shared
// with the other three detail routes: src/components/display/DetailChart.tsx.
import type { JSX } from 'react';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/navigation/Screen';
import { Card } from '@/components/display/Card';
import { EmptyState } from '@/components/display/EmptyState';
import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { Skeleton } from '@/components/display';
import {
  Axis,
  BreakdownRow,
  ChartHeader,
  HERO_H,
  KickerTitle,
  Plot,
  SEC_H,
  StatLine,
  heroLabels,
  type Col,
} from '@/components/display/DetailChart';
import { Text } from '@/components/primitives/Text';
import { categoryAccent, color, radius, space } from '@/lib/design/tokens';
import { formatDuration, formatNumber, formatRelativeDate } from '@/lib/formatting';
import { mean, useEnergyRange, weekdayLetter } from '@/lib/data/energyRange';
import { weekOf } from '@/lib/data/foodDays';
import { useGymStore } from '@/lib/data/gymStore';
import { minutesByDate, sessionsOn, useGymRange } from '@/lib/data/gymRange';
import { useLocalDay } from '@/lib/data/useLocalDay';
import { usePushOnce } from '@/lib/nav';
import { useUnitPreferences } from '@/lib/settings/store';
import { formatEnergy, kcalToDisplay } from '@/lib/units';
import type { EnergyBalance } from '@/lib/types';
import type { GymSession } from '@/lib/api';

const RANGE_DAYS = 14;
/** The design's chart right gutter and scale value label box, on both charts. */
const CHART_GUTTER_W = 44;
const SCALE_LABEL_W = 40;

// ---------------------------------------------------------------------------
// Training bindings
// ---------------------------------------------------------------------------

/** "Push day · 52 min", "Push day", "52 min" — whatever was actually recorded. */
function sessionSummary(sessions: GymSession[]): string {
  const parts = sessions.map((s) =>
    [s.name, s.duration_minutes != null ? formatDuration(s.duration_minutes) : null].filter(Boolean).join(' · '),
  );
  return parts.filter((p) => p.length > 0).join(' · ');
}

export default function TrainingDetailScreen(): JSX.Element {
  const { t } = useTranslation();
  const { pushOnce } = usePushOnce();
  const today = useLocalDay();
  const { sessions, dates, loading, error, refetch } = useGymRange(RANGE_DAYS, today);
  // A session logged from here (the empty state opens Log gym), and again once the server has
  // it, changes the stored sessions: read the range again, or it stays as it was before.
  const stored = useGymStore((s) => s.sessions);
  const readWith = useRef(stored);
  useEffect(() => {
    if (readWith.current === stored) return;
    readWith.current = stored;
    refetch();
  }, [stored, refetch]);
  const energy = useEnergyRange(today);
  // A landed read of this week always holds every day up to today, so held days that stop
  // before this Monday are the week before alone (this week's read failed: a failed read here,
  // not a week with no energy data) or an older read (see energyRereading).
  const noEnergyThisWeek = energy.days.length > 0 && energy.days[energy.days.length - 1].date < weekOf(today)[0];
  // The day these days were read for. Past midnight into a new week, or back from days away,
  // the days held are an older read with nothing of this week to keep, and the new read has
  // not landed to fail.
  const [energyRead, setEnergyRead] = useState({ days: energy.days, today });
  if (energyRead.days !== energy.days) setEnergyRead({ days: energy.days, today });
  const energyRereading = noEnergyThisWeek && energyRead.today !== today;
  const energyWeekMissing = noEnergyThisWeek && !energyRereading;

  return (
    <Screen variant="floating" detail showBack contentStyle={{ gap: space.lg }}>
      <KickerTitle kicker={t('dashboard.training')} title={t('dashboard.workouts')} tint={categoryAccent.positive} />
      {loading ? (
        <>
          <Skeleton height={HERO_H} rounded={radius.xl} />
          <Skeleton height={SEC_H} rounded={radius.xl} />
        </>
      ) : error ? (
        <LoadFailedNotice message={t('gym.loadFailed')} onRetry={refetch} />
      ) : sessions.length === 0 ? (
        <EmptyState
          icon="barbell"
          title={t('dashboard.trainingNoSessionsTitle')}
          message={t('dashboard.trainingNoSessionsMessage')}
          actionLabel={t('addMenu.logGymSession')}
          onAction={() => pushOnce('/gym/log-session')}
        />
      ) : (
        <Body
          sessions={sessions}
          dates={dates}
          energyDays={energy.days}
          energyLoading={energy.loading || energyRereading}
          energyError={energy.isError || energyWeekMissing}
          onEnergyRetry={energy.refetch}
        />
      )}
    </Screen>
  );
}

function Body({
  sessions,
  dates,
  energyDays,
  energyLoading,
  energyError,
  onEnergyRetry,
}: {
  sessions: GymSession[];
  dates: string[];
  energyDays: EnergyBalance[];
  energyLoading: boolean;
  energyError: boolean;
  onEnergyRetry: () => void;
}): JSX.Element {
  const { t } = useTranslation();
  const energyUnit = useUnitPreferences().energy;
  const minutes = minutesByDate(sessions, dates);
  // This calendar week, Monday to today: the week Summary Workouts counts
  // (summaryCards.ts workoutsWeek). The range ends today and spans 14 days, so
  // it always covers it.
  const today = dates[dates.length - 1];
  const weekDates = weekOf(today).filter((d) => d <= today);
  const weekMinutes = minutesByDate(sessions, weekDates);

  const weekSessions = weekDates.reduce((n, d) => n + sessionsOn(sessions, d).length, 0);
  const weekTimed = weekMinutes.filter((m): m is number => m != null);
  const weekTotal = weekTimed.reduce((a, b) => a + b, 0);
  const trained = minutes.filter((m): m is number => m != null && m > 0);
  const avgSession = mean(trained);

  // Hero: minutes trained per day. 0 is a real rest day; null is a session
  // whose duration was never recorded, and gets no bar at all.
  const heroScale = Math.max(1, ...trained);
  const heroCols: Col[] = dates.map((d, i) => {
    const m = minutes[i];
    return {
      key: d,
      dim: i !== dates.length - 1,
      bars: m == null || m === 0 ? [] : [{ h: (m / heroScale) * HERO_H, tint: categoryAccent.positive }],
    };
  });

  // Secondary: the day-level training energy the server computed. Per-session
  // calories do not exist, so nothing here is attributed to one session. The
  // same Monday-to-today week as the counts above.
  const energyWeek = energyDays.filter((d) => weekDates.includes(d.date));
  const secScale = Math.max(1, ...energyWeek.map((d) => d.calories_out_exercise));
  const secCols: Col[] = energyWeek.map((d) => ({
    key: d.date,
    bars: [{ h: (d.calories_out_exercise / secScale) * SEC_H, tint: categoryAccent.positive }],
  }));
  const gymKcal = energyWeek.reduce((a, d) => a + d.calories_out_exercise, 0);

  const rowMax = Math.max(1, ...trained);

  return (
    <>
      {/* Hero — sessions this week, then fourteen days of minutes. */}
      <Card variant="elevated">
        <View style={{ gap: space.lg }}>
          <StatLine
            value={String(weekSessions)}
            unit={t('dashboard.sessionsThisWeek', { count: weekSessions })}
            sub={weekTotal > 0 ? t('dashboard.durationTrained', { value: formatDuration(weekTotal) }) : undefined}
            tight
          />
          <View style={{ gap: space.sm }}>
            <ChartHeader title={t('dashboard.minutesTrained')} note={t('dashboard.lastDays', { count: dates.length })} hero />
            {trained.length === 0 ? (
              <EmptyState
                icon="chart.bar.xaxis"
                title={t('dashboard.trainingNoDurationsTitle')}
                message={t('dashboard.trainingNoDurationsMessage')}
              />
            ) : (
              <>
                <Plot
                  cols={heroCols}
                  height={HERO_H}
                  ceiling={t('dashboard.minutesCeiling', { value: formatNumber(heroScale) })}
                  gutterWidth={CHART_GUTTER_W}
                  scaleLabelWidth={SCALE_LABEL_W}
                  summary={t('dashboard.trainingMinutesSummary', { count: dates.length, value: formatNumber(heroScale) })}
                />
                <Axis labels={heroLabels(dates)} gutterWidth={CHART_GUTTER_W} />
              </>
            )}
          </View>
          {avgSession != null ? (
            <Text variant="footnote" color={color.secondaryLabel}>
              {t('dashboard.trainingTimedAverage', { count: trained.length, total: dates.length, value: formatDuration(avgSession) })}
            </Text>
          ) : null}
        </View>
      </Card>

      {/* Secondary — what the server attributed to training, day by day. */}
      <Card variant="elevated">
        <View style={{ gap: space.md }}>
          <ChartHeader title={t('dashboard.trainingEnergy')} note={t('dashboard.thisWeek')} />
          {energyLoading ? (
            <Skeleton height={SEC_H} rounded={radius.xl} />
          ) : energyError ? (
            <LoadFailedNotice message={t('dashboard.energyLoadFailed')} onRetry={onEnergyRetry} />
          ) : energyWeek.length === 0 ? (
            <EmptyState
              icon="flame"
              title={t('dashboard.trainingNoEnergyTitle')}
              message={t('dashboard.trainingNoEnergyMessage')}
            />
          ) : (
            <>
              <Plot
                cols={secCols}
                height={SEC_H}
                ceiling={formatNumber(kcalToDisplay(secScale, energyUnit))}
                gutterWidth={CHART_GUTTER_W}
                scaleLabelWidth={SCALE_LABEL_W}
                summary={t('dashboard.trainingEnergySummary', { count: energyWeek.length, value: formatEnergy(secScale, energyUnit) })}
              />
              <Axis labels={energyWeek.map((d) => weekdayLetter(d.date))} gutterWidth={CHART_GUTTER_W} />
              <Text variant="footnote" color={color.secondaryLabel}>
                {t('dashboard.trainingEnergyAttributed', { value: formatEnergy(gymKcal, energyUnit) })}
              </Text>
            </>
          )}
        </View>
      </Card>

      {/* Breakdown — every day of this week, and what was logged on it. */}
      <Card variant="elevated">
        <View style={{ gap: space.lg }}>
          <Text variant="bodyMedium" color={color.label} accessibilityRole="header">
            {t('dashboard.breakdown')}
          </Text>
          {weekDates.map((d, i) => {
            const m = weekMinutes[i];
            const onDay = sessionsOn(sessions, d);
            const summary = sessionSummary(onDay);
            return (
              <BreakdownRow
                key={d}
                tint={onDay.length > 0 ? categoryAccent.positive : color.light3}
                label={formatRelativeDate(new Date(`${d}T00:00:00`))}
                sub={onDay.length === 0 ? t('dashboard.restDay') : summary.length > 0 ? summary : t('dashboard.sessionLogged')}
                value={m == null ? '—' : m === 0 ? '0' : formatNumber(m)}
                unit={m == null ? undefined : t('dashboard.min')}
                fraction={m == null ? 0 : m / rowMax}
              />
            );
          })}
        </View>
      </Card>

      <Text variant="footnote" color={color.tertiaryLabel} style={{ paddingHorizontal: space.xs }}>
        {t('dashboard.trainingNote')}
      </Text>
    </>
  );
}
