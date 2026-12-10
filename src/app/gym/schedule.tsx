// My Schedule — the 7-day weekly plan. Each row shows the assigned workout (or
// "Rest day"); tapping opens a sheet to pick one of the user's templates or a
// rest day. The row updates at once; if the save fails, the row goes back to the
// read schedule and a toast says so. Offline it is queued and stays, and a toast
// says it will sync. Either way the schedule is read again.
import type { Href } from 'expo-router';
import { useRef, useState, useSyncExternalStore } from 'react';
import { PixelRatio, ScrollView, useWindowDimensions, View, type TextStyle } from 'react-native';
import { useTranslation } from 'react-i18next';

import { showToast, type ToastInput } from '@/components/display/toastStore';
import { Card } from '@/components/display/Card';
import { LoadFailedNotice, Skeleton } from '@/components/display';
import { BottomSheet } from '@/components/navigation/BottomSheet';
import { Screen } from '@/components/navigation/Screen';
import { Icon } from '@/components/primitives/Icon';
import { Pressable } from '@/components/primitives/Pressable';
import { Text } from '@/components/primitives/Text';
import { sessionExpiredToast } from '@/lib/auth/sessionExpiredToast';
import { useSchedule, useTemplates } from '@/lib/data/gymSchedule';
import { saveScheduleDay } from '@/lib/data/mutations';
import { categoryAccent, color, layout, opacity, radius, space, surface } from '@/lib/design/tokens';
import { usePushOnce, useRevalidateOnReturn } from '@/lib/nav';
import { queueSession, subscribe } from '@/lib/offline/queue';
import type { ScheduleDay, WorkoutTemplate } from '@/lib/types';

/** Weekday gutter — every workout name starts on one edge (design §3.6). */
const DAY_WIDTH = 42;
/** A day_of_week (0 = Sunday) named in the app language: "Mon" short, "Monday" long.
 *  1 January 2023 was a Sunday, so it anchors the index. */
const weekdayName = (dayOfWeek: number, language: string, weekday: 'short' | 'long'): string =>
  new Date(2023, 0, 1 + dayOfWeek).toLocaleDateString(language, { weekday });
/** The design's gap between a workout's three lines, tighter than the spacing scale. */
const WORKOUT_TEXT_GAP = 3;
const WEEK_ROW_MIN_HEIGHT = 58;
const WEEK_ROW_DOT = 9;
const WEEK_ROW_TEXT_GAP = 1;
const WEEK_ROW_PRESSED_OPACITY = 0.6;
const SHEET_ROW_MIN_HEIGHT = 56;
const SHEET_ROW_TEXT_GAP = 1;
const SHEET_TICK = 17;
const SHEET_LIST_MAX_HEIGHT = 0.7;

const dayLabelStyle = (): TextStyle => ({ fontSize: 15, fontWeight: '600', lineHeight: 20 * PixelRatio.getFontScale() });
const sheetRowNameStyle = (): TextStyle => ({ fontSize: 15, fontWeight: '500', lineHeight: 20 * PixelRatio.getFontScale() });

// A day's choice shows over the read schedule until the next read, and belongs to the
// session it was made in: a new one starts afresh, and a save that fails after it says nothing.
export default function ScheduleScreen() {
  const session = useSyncExternalStore(subscribe, queueSession);
  return <Schedule key={session} session={session} />;
}

function Schedule({ session }: { session: number }) {
  const { t, i18n } = useTranslation();
  const { schedule, loading: sLoading, isError: sError, refetch, revalidate: revalidateSchedule } = useSchedule();
  const { templates, loading: tLoading, revalidate: revalidateTemplates } = useTemplates();
  // New or Edit workout saves and goes back here: read the workouts and the week again.
  useRevalidateOnReturn(revalidateSchedule);
  useRevalidateOnReturn(revalidateTemplates);
  const { pushOnce } = usePushOnce();
  // Optimistic per-day overrides keyed by day_of_week — render these over the
  // fetched rows so a choice shows immediately, even offline.
  const [overrides, setOverrides] = useState<Record<number, ScheduleDay>>({});
  // Each day's latest choice: a refusal of an earlier one must not undo it.
  const latestChoice = useRef<Record<number, ScheduleDay>>({});
  const [activeDay, setActiveDay] = useState<ScheduleDay | null>(null);
  const { height: windowHeight } = useWindowDimensions();

  const loading = sLoading || tLoading;

  // A choice holds its workout as read when it was made; show the workout as read now,
  // so a rename from My workouts reaches the day too.
  const rowFor = (day: ScheduleDay): ScheduleDay => {
    const choice = overrides[day.day_of_week];
    if (!choice) return day;
    return { ...choice, template: templates.find((tpl) => tpl.id === choice.template_id) ?? choice.template };
  };

  const choose = async (day: ScheduleDay, templateId: string | null) => {
    const template = templateId ? templates.find((tpl) => tpl.id === templateId) ?? null : null;
    const optimistic: ScheduleDay = {
      day_of_week: day.day_of_week,
      day_name: day.day_name,
      is_rest_day: templateId === null,
      template_id: templateId,
      template,
    };
    latestChoice.current[day.day_of_week] = optimistic;
    setOverrides((o) => ({ ...o, [day.day_of_week]: optimistic }));
    setActiveDay(null);
    let queuedToast: ToastInput = { message: t('labelScan.savedOffline'), tone: 'success' };
    try {
      const saved = await saveScheduleDay(day.day_of_week, templateId, () => {
        queuedToast = sessionExpiredToast();
      });
      if (queueSession() !== session) return;
      // Queued: the choice stays on screen and syncs when the connection or session is back.
      if (!saved) showToast(queuedToast);
    } catch {
      if (queueSession() !== session || latestChoice.current[day.day_of_week] !== optimistic) return;
      // Roll back the optimistic row — the server refused it.
      setOverrides((o) => {
        const next = { ...o };
        delete next[day.day_of_week];
        return next;
      });
      showToast({ message: t('gymSchedule.saveFailed'), tone: 'error' });
    }
    refetch();
  };

  return (
    <Screen variant="floating" showBack contentStyle={{ gap: space.xl }}>
      {/* Own title, not Screen's: the design sets it flush with no tracking. */}
      <Text variant="title1" color={color.label} accessibilityRole="header">
        {t('gym.mySchedule')}
      </Text>
      {loading ? (
        <View style={{ gap: space.md }}>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} width="100%" height={64} rounded={radius.md} />
          ))}
        </View>
      ) : sError && schedule.length === 0 ? (
        <LoadFailedNotice message={t('gym.loadFailed')} onRetry={refetch} />
      ) : (
        /* The design keeps the whole week in ONE elevated card, rows split by a
           hairline: day label, a trained dot, the workout, then a chevron. */
        <Card variant="elevated" padded={false} style={{ paddingVertical: space.sm, paddingHorizontal: space.lg }}>
          {[...schedule].sort((a, b) => (a.day_of_week + 6) % 7 - (b.day_of_week + 6) % 7).map((day, i) => {
            const row = rowFor(day);
            const muscles = row.template ? musclePhrase(row.template) : '';
            const count = row.template ? t('gym.exerciseCount', { count: row.template.exercises.length }) : '';
            return (
              <Pressable
                key={day.day_of_week}
                onPress={() => setActiveDay(day)}
                haptic={false}
                minTapTarget={false}
                accessibilityLabel={t('gymSchedule.rowLabel', {
                  day: weekdayName(day.day_of_week, i18n.language, 'long'),
                  workout: row.template ? row.template.name : t('gymSchedule.restDay'),
                })}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.md,
                  minHeight: WEEK_ROW_MIN_HEIGHT,
                  borderTopWidth: i === 0 ? 0 : layout.hairline,
                  borderTopColor: surface.divider,
                  opacity: pressed ? WEEK_ROW_PRESSED_OPACITY : opacity.full,
                })}
              >
                {/* The design's three-letter day ("Mon"); the full name clipped
                    to "Tues…" in this column. VoiceOver still reads it in full
                    from the row's accessibilityLabel. */}
                <Text color={color.label} style={[dayLabelStyle(), { width: DAY_WIDTH }]} numberOfLines={1}>
                  {weekdayName(day.day_of_week, i18n.language, 'short')}
                </Text>
                <View
                  style={{
                    width: WEEK_ROW_DOT,
                    height: WEEK_ROW_DOT,
                    borderRadius: radius.full,
                    backgroundColor: row.template ? categoryAccent.streak : color.light2,
                  }}
                />
                <View style={{ flex: 1, gap: WEEK_ROW_TEXT_GAP }}>
                  <Text
                    color={row.template ? color.label : color.secondaryLabel}
                    style={sheetRowNameStyle()}
                    numberOfLines={1}
                  >
                    {row.template ? row.template.name : t('gymLog.restDayTitle')}
                  </Text>
                  <Text variant="footnote" color={color.secondaryLabel} numberOfLines={1}>
                    {row.template ? (muscles ? `${count} · ${muscles}` : count) : t('gymSchedule.noWorkout')}
                  </Text>
                </View>
                {/* Decorative — the row itself carries the label and the action. */}
                <Icon name="chevron-forward" size={14} color={color.tertiaryLabel} />
              </Pressable>
            );
          })}
        </Card>
      )}

      {!loading && templates.length > 0 ? <MyWorkouts templates={templates} days={schedule.map(rowFor)} /> : null}

      <BottomSheet
        visible={activeDay !== null}
        onClose={() => setActiveDay(null)}
        title={
          activeDay
            ? t('gymSchedule.sheetTitle', { day: weekdayName(activeDay.day_of_week, i18n.language, 'long') })
            : undefined
        }
      >
        {activeDay ? (
          <ScrollView
            style={{ maxHeight: windowHeight * SHEET_LIST_MAX_HEIGHT }}
            contentContainerStyle={{ gap: space.sm }}
          >
            {templates.map((template) => (
              <SheetRow
                key={template.id}
                label={template.name}
                sublabel={t('gym.exerciseCount', { count: template.exercises.length })}
                selected={rowFor(activeDay).template_id === template.id}
                onPress={() => choose(activeDay, template.id)}
              />
            ))}
            {/* No workouts yet: the picker offers the one way to make one. */}
            {templates.length === 0 ? (
              <SheetRow
                label={t('gymTemplates.newWorkoutLabel')}
                sublabel={t('gymTemplates.emptyMessage')}
                selected={false}
                onPress={() => pushOnce('/gym/new-template', () => setActiveDay(null))}
              />
            ) : null}
            <SheetRow
              label={t('gymLog.restDayTitle')}
              sublabel={t('gymSession.nothingScheduled')}
              selected={rowFor(activeDay).template_id === null}
              onPress={() => choose(activeDay, null)}
            />
          </ScrollView>
        ) : null}
      </BottomSheet>
    </Screen>
  );
}

/** The exercises' primary muscles in plan order, as the design words them: "Chest · shoulders". */
function musclePhrase(template: WorkoutTemplate): string {
  const muscles = new Set(template.exercises.flatMap((te) => te.exercise?.muscle_group_primary ?? []));
  const phrase = [...muscles].join(' · ').replace(/_/g, ' ');
  return phrase.charAt(0).toUpperCase() + phrase.slice(1);
}

function MyWorkouts({ templates, days }: { templates: WorkoutTemplate[]; days: ScheduleDay[] }) {
  const { t, i18n } = useTranslation();
  const { pushOnce } = usePushOnce();
  return (
    <View style={{ gap: space.md }}>
      <Text
        variant="label"
        color={color.secondaryLabel}
        style={{ paddingHorizontal: space.xs, letterSpacing: 1.1, textTransform: 'uppercase' }}
      >
        {t('gym.myWorkouts')}
      </Text>
      {templates.map((template) => {
        const count = t('gym.exerciseCount', { count: template.exercises.length });
        const muscles = musclePhrase(template);
        const sub = muscles ? `${count} · ${muscles}` : count;
        // Monday first, as the design lists them.
        const scheduled = days
          .filter((day) => day.template_id === template.id)
          .sort((a, b) => (a.day_of_week + 6) % 7 - (b.day_of_week + 6) % 7)
          .map((day) => weekdayName(day.day_of_week, i18n.language, 'short'));
        const when = scheduled.length > 0 ? t('gym.everyDays', { days: scheduled.join(', ') }) : t('gym.notScheduled');
        return (
          <Card
            key={template.id}
            variant="elevated"
            padded={false}
            onPress={() => pushOnce(`/gym/new-template?id=${template.id}` as Href)}
            accessibilityLabel={`${template.name}, ${sub}, ${when}`}
            style={{ borderRadius: radius.lg, padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md }}
          >
            <View style={{ flex: 1, gap: WORKOUT_TEXT_GAP }}>
              <Text variant="bodyMedium" color={color.label}>
                {template.name}
              </Text>
              <Text variant="footnote" color={color.secondaryLabel}>
                {sub}
              </Text>
              <Text variant="caption" color={color.tertiaryLabel}>
                {when}
              </Text>
            </View>
            {/* Decorative — the card carries the label and the action. */}
            <Icon name="chevron-forward" size={14} color={color.gray400} />
          </Card>
        );
      })}
    </View>
  );
}

function SheetRow({
  label,
  sublabel,
  selected,
  onPress,
}: {
  label: string;
  sublabel: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      haptic={false}
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        minHeight: SHEET_ROW_MIN_HEIGHT,
        paddingHorizontal: space.lg,
        borderRadius: radius.md,
        backgroundColor: pressed ? surface.tilePressed : selected ? surface.tile : 'transparent',
      })}
    >
      <View style={{ flex: 1, gap: SHEET_ROW_TEXT_GAP }}>
        <Text color={color.label} style={sheetRowNameStyle()}>
          {label}
        </Text>
        <Text variant="footnote" color={color.secondaryLabel}>
          {sublabel}
        </Text>
      </View>
      {selected ? <Icon name="checkmark" size={SHEET_TICK} color={color.label} /> : null}
    </Pressable>
  );
}
