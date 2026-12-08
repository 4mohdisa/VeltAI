// C12 · Meal history
// List by date, descending. Each day shows date, total calories, and gym status
// (checkmark or dash). A row opens that day on the Food tab, as the calendar does.
//
// This screen used to render a module-level literal array of six days
// ('Today 1240 kcal', 'Yesterday 2080 kcal', …) as the user's own history, with
// a 600 ms fake loading state and a pull-to-refresh that spun for 700 ms and
// changed nothing. It now fetches the real per-day totals from
// /api/food/summary and the real sessions from the gym store.
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Icon } from '@/components/primitives/Icon';
import { Pressable } from '@/components/primitives/Pressable';

import { Screen } from '@/components/navigation/Screen';
import { Card } from '@/components/display/Card';
import { EmptyState } from '@/components/display/EmptyState';
import { ErrorState } from '@/components/display/ErrorState';
import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { SkeletonList } from '@/components/display/LoadingSkeleton';
import { Text } from '@/components/primitives/Text';
import { color, layout, space } from '@/lib/design/tokens';
import { haptics } from '@/lib/haptics';
import { dateLocale, formatCalories } from '@/lib/formatting';
import { api } from '@/lib/api';
import { useFoodStore } from '@/lib/data/foodStore';
import { addDays, isoDate } from '@/lib/date/localDate';
import { GYM_SESSION_HYDRATE_LIMIT } from '@/lib/data/hooks';
import { storeInSession } from '@/lib/data/session';
import { useLocalDay } from '@/lib/data/useLocalDay';
import { closeOrFallback } from '@/lib/nav';
import { queueSession, subscribe } from '@/lib/offline/queue';

const DAYS = 7;

type DayRow = { iso: string; kcal: number; gym: boolean };

/** Local-calendar ISO date `offset` days before today (not UTC — a user logging
 *  at 9pm must not see their evening meals land on tomorrow). */
function isoDaysAgo(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  return isoDate(d);
}

/** "Today" / "Yesterday" against the day now, else a short date in the app language (not the device's). */
function labelFor(iso: string, today: string, t: TFunction, language: string): string {
  if (iso === today) return t('foodLog.today');
  if (iso === addDays(today, -1)) return t('history.yesterday');
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(dateLocale(language), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

/** The thrown value as an Error; the message is never shown to the user. */
const asLoadError = (e: unknown): Error => (e instanceof Error ? e : new Error('Could not load history'));

async function readDays(): Promise<DayRow[]> {
  const days = Array.from({ length: DAYS }, (_, i) => ({ iso: isoDaysAgo(i) }));
  // Sessions come from the API rather than the gym store: the store's mapper
  // converts date to a display label ('Today', 'Mon 14 Jul') and loses the ISO
  // day we need to match against, so the store cannot answer this question.
  const gymRows = await api.gym.listSessions({
    from: days[DAYS - 1].iso,
    limit: GYM_SESSION_HYDRATE_LIMIT,
  });
  const gymDays = new Set(gymRows.map((r) => r.date));
  // One request per day: /api/food/summary is per-date. A failure on any day
  // fails the screen rather than showing a partial history that reads as
  // "you ate nothing that day".
  const summaries = await Promise.all(days.map((d) => api.foodLogs.summary(d.iso)));
  return days.map((d, i) => ({
    iso: d.iso,
    kcal: summaries[i]?.calories ?? 0,
    gym: gymDays.has(d.iso),
  }));
}

// What is read belongs to the session it was read in: a new one starts afresh, and an
// answer that comes after it counts for nothing.
export default function MealHistoryScreen() {
  const session = useSyncExternalStore(subscribe, queueSession);
  return <MealHistory key={session} />;
}

function MealHistory() {
  const { t, i18n } = useTranslation();
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [rows, setRows] = useState<DayRow[]>([]);
  const setSelectedDate = useFoodStore((s) => s.setSelectedDate);
  // Past midnight the labels move on with the day, and the new day is read.
  const today = useLocalDay();

  const openDay = (iso: string) => {
    setSelectedDate(iso);
    closeOrFallback('/(tabs)/food');
  };

  const load = useCallback((finish: () => void) => {
    storeInSession(readDays(), (days) => {
      setRows(days);
      setError(null);
      finish();
    }).catch((e: unknown) => {
      setError(asLoadError(e));
      finish();
    });
  }, []);

  useEffect(() => load(() => setLoading(false)), [load, today]);

  const onRefresh = useCallback(() => {
    haptics.impactLight(); // pull-to-refresh trigger
    setRefreshing(true);
    load(() => setRefreshing(false));
  }, [load]);

  // A day with no logged food is a real answer, but a history of nothing but
  // zeroes is just noise — treat "never logged anything" as empty.
  const hasAnything = rows.some((r) => r.kcal > 0 || r.gym);

  return (
    <Screen
      grouped
      title={t('foodLog.mealHistory')}
      showBack
      backLabel={t('food.title')}
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      {error && rows.length > 0 ? (
        <LoadFailedNotice message={t('history.loadFailed')} onRetry={onRefresh} />
      ) : null}
      {loading ? (
        <SkeletonList rows={5} />
      ) : error && rows.length === 0 ? (
        <ErrorState
          message={t('history.loadFailed')}
          onRetry={() => {
            setLoading(true);
            load(() => setLoading(false));
          }}
        />
      ) : !hasAnything ? (
        <EmptyState
          icon="clock"
          title={t('history.emptyTitle')}
          message={t('history.emptyMessage')}
        />
      ) : (
        <Card padded={false}>
          {rows.map((day, i) => {
            const label = labelFor(day.iso, today, t, i18n.language);
            return (
              <Pressable
                key={day.iso}
                onPress={() => openDay(day.iso)}
                accessibilityLabel={t(day.gym ? 'history.rowGymDone' : 'history.rowGymMissed', {
                  day: label,
                  energy: formatCalories(day.kcal),
                })}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.md,
                  padding: space.lg,
                  borderTopWidth: i === 0 ? 0 : layout.hairline,
                  borderTopColor: color.gray100,
                }}
              >
                <View style={{ flex: 1, gap: space.xs }}>
                  <Text variant="bodyBold" color={color.black}>
                    {label}
                  </Text>
                  <Text variant="footnote" color={color.gray500}>
                    {formatCalories(day.kcal)}
                  </Text>
                </View>
                <Icon
                  name={day.gym ? 'checkmark-circle' : 'remove-circle-outline'}
                  size={20}
                  color={day.gym ? color.black : color.gray400}
                />
              </Pressable>
            );
          })}
        </Card>
      )}
    </Screen>
  );
}
