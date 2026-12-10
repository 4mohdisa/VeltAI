// D1 · Gym log (default)
// Design-file pass: a grey page with a floating blurred header — date eyebrow +
// large "Gym" title inside the scroll, then the streak strip, the
// month calendar, today's session, muscle focus, gym habits, the log CTA and the
// training list. Same data, same routes; only the surfaces changed.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useFocusEffect, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/display/Card';
import { SettingsList } from '@/components/display/SettingsList';
import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { Skeleton } from '@/components/display/LoadingSkeleton';
import { Text } from '@/components/primitives/Text';
import { GymSessionButton } from '@/components/domain/GymSessionButton';
import { GymCalendar } from '@/components/domain/GymCalendar';
import { FloatingHeader } from '@/components/navigation/FloatingHeader';
import { ProfileAvatarButton } from '@/components/navigation/ProfileAvatarButton';
import { TodayCard, MuscleChart, MyScheduleCard, GymPatternsCard } from '@/components/gym';
import { categoryAccent, color, motion, space, surface } from '@/lib/design/tokens';
import { useReduceMotion } from '@/lib/design/reduceMotion';
import { useGym } from '@/lib/data';
import { addMonths } from '@/lib/data/foodDays';
import { fromIso } from '@/lib/date/localDate';
import { useFoodStore } from '@/lib/data/foodStore';
import { currentStreak } from '@/lib/data/gymStore';
import { monthSummary, monthTitle, monthView, useGymMonth } from '@/lib/data/gymRange';
import { useLocalDay } from '@/lib/data/useLocalDay';
import { formatWeekdayDate } from '@/lib/formatting';
import { usePushOnce } from '@/lib/nav';

// The design's lumeFade on the page. Reanimated needs the curve as a function, so
// this is motion.easing.enter's bezier. Runs on mount only: the tab stays mounted,
// so it plays once per launch.
const PAGE_ENTRANCE = FadeInDown.duration(motion.duration.fast)
  .easing(Easing.bezier(0, 0, 0.2, 1))
  .withInitialValues({ opacity: 0, transform: [{ translateY: space.sm }] });

/** The design's gap between the streak strip's flame, count, label and footnote. No spacing token is 11. */
const STREAK_STRIP_GAP = 11;

/** The design's static streak flame (bundle :36): an outer flame with the inner flame cut out. */
const STREAK_FLAME_PATH =
  'M12 2.8C15.4 6 18 9 18 12.2A6.2 6.2 0 015.8 12.2C5.8 9 8.6 6 12 2.8zM12 9.4c-1.5 1.4-2.6 2.7-2.6 4.1a2.6 2.6 0 005.2 0c0-1.4-1.1-2.7-2.6-4.1z';

export default function GymLogScreen() {
  const { t } = useTranslation();
  const reduceMotion = useReduceMotion();
  const today = useLocalDay();
  const followToday = useFoodStore((s) => s.followToday);
  useEffect(followToday, [followToday, today]);
  const {
    data: { streak, loggedDays, frozenDates },
    isLoading: gymLoading,
    error: gymError,
    refetch,
  } = useGym();
  // Until a read lands the store holds its seed (13 days in dev), not this user's streak.
  // A read again after one has landed keeps that streak on screen.
  const [gymRead, setGymRead] = useState(false);
  if (!gymRead && !gymLoading && !gymError) setGymRead(true);
  const streakPending = gymLoading && !gymRead;
  const insets = useSafeAreaInsets();
  // Native pull-to-refresh: re-run the gym hydration; spinner clears on a short
  // trailing delay since refetch is fire-and-forget by design.
  const [refreshing, setRefreshing] = useState(false);
  // V7: the month on screen, as any ISO day inside it (null = this month). Paging
  // stops at this month — there is nothing to show for one that hasn't happened.
  const [pastMonth, setPastMonth] = useState<string | null>(null);
  const month = pastMonth ?? today;
  const pageBy = (months: number) => {
    const next = addMonths(month, months);
    setPastMonth(next.slice(0, 7) < today.slice(0, 7) ? next : null);
  };
  const { sessions: monthSessions, loading: monthLoading, error: monthError, refetch: refetchMonth } = useGymMonth(month);
  const view = useMemo(
    () => monthView(month, today, monthSessions, loggedDays, [streak.freezeDate ?? '', ...frozenDates]),
    [month, today, monthSessions, loggedDays, streak.freezeDate, frozenDates],
  );
  // The streak strip counts this calendar month, whichever month the calendar pages to.
  // ponytail: on this month this repeats the calendar's read; share it if the request count matters.
  const { sessions: currentSessions, loading: currentLoading, error: currentError, refetch: refetchCurrent } =
    useGymMonth(today);
  const currentMonthCount = useMemo(
    () => monthView(today, today, currentSessions, loggedDays, []).sessions,
    [today, currentSessions, loggedDays],
  );
  // Never a number while the month is still loading or failed to load: that is
  // how a real streak ended up beside a false "0 sessions".
  const summary = monthLoading
    ? t('gym.loadingSessions')
    : monthError
      ? t('gym.monthLoadFailed')
      : monthSummary(view);
  // Back from logging a session: re-read the month so the server's row, with its
  // real duration, replaces the local echo.
  useFocusEffect(
    useCallback(() => {
      refetchMonth();
      refetchCurrent();
    }, [refetchMonth, refetchCurrent]),
  );
  // One push per visit, whichever row or button is tapped: a quick second tap would open its
  // screen twice. Coming back to the Gym tab arms it again.
  const { pushOnce } = usePushOnce();
  const reload = useCallback(() => {
    refetch();
    refetchMonth();
    refetchCurrent();
  }, [refetch, refetchMonth, refetchCurrent]);
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    reload();
    setTimeout(() => setRefreshing(false), 800);
  }, [reload]);
  // The streak, the month and the log button are about today, so a new day is a new read.
  const readOn = useRef(today);
  useEffect(() => {
    if (readOn.current === today) return;
    readOn.current = today;
    reload();
  }, [today, reload]);
  // The date eyebrow — today, the day this screen is about.
  // Device locale, like food/history — the design's order is en-GB's, but the
  // user's own formatting wins over copying the prototype's string.
  const dateLine = formatWeekdayDate(fromIso(today));

  return (
    // No SafeAreaView top edge: the scroll runs under the status bar so the
    // blurred header strip has something to blur (same recipe as Screen's
    // 'floating' variant, which a tab screen cannot use — it owns no back bar).
    <View style={{ flex: 1, backgroundColor: surface.backgroundAlt }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + space.md,
          paddingHorizontal: space.lg,
          paddingBottom: 158,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.black} />}
      >
        <Animated.View entering={reduceMotion ? undefined : PAGE_ENTRANCE} style={{ gap: 14 }}>
          {/* Date eyebrow + large title (HIG §4.2) — inside the scroll, so it
              passes under the blur rather than sitting in a bar. */}
          <View style={{ paddingHorizontal: space.xs }}>
            {/* On the wrapper: a Text's own minHeight would leave the line at the top, not centred as in the design. */}
            <View style={{ minHeight: 26, justifyContent: 'center' }}>
              <Text variant="label" color={color.secondaryLabel} style={{ textTransform: 'uppercase', letterSpacing: 1.1 }}>
                {dateLine}
              </Text>
            </View>
            <Text variant="title1" color={color.label} accessibilityRole="header" style={{ letterSpacing: -0.6, paddingRight: 52 }}>
              {t('gym.title')}
            </Text>
          </View>

          {/* The streak read failed. Until one has landed the store holds its seed, so
              the strip shows no count, as the Summary streak does. While it reads again,
              a spinner stands in for Try again, as on the streak screen. */}
          {gymError ? (
            <LoadFailedNotice
              busy={gymLoading}
              message={t(gymLoading ? 'dashboard.streakLoading' : 'gym.loadFailed')}
              onRetry={refetch}
            />
          ) : null}

          {/* Streak strip: flame, count and the right-aligned sessions and freezes footnote on one line. */}
          <Card
            variant="elevated"
            padded={false}
            onPress={() => pushOnce('/gym/streak')}
            accessibilityLabel={
              gymRead
                ? t('gym.streakDetailLabel', { count: streak.current })
                : t(gymError ? 'dashboard.streakLoadError' : 'dashboard.streakLoading')
            }
            style={{ paddingVertical: space.md, paddingHorizontal: space.lg }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: STREAK_STRIP_GAP }}>
              <Svg width={space.xl} height={space.xl} viewBox="0 0 24 24">
                <Path fillRule="evenodd" fill={categoryAccent.streak} d={STREAK_FLAME_PATH} />
              </Svg>
              {streakPending ? (
                <Skeleton width="40%" height={18} />
              ) : gymRead ? (
                <>
                  <Text variant="statSmall" color={color.label}>
                    {streak.current}
                  </Text>
                  <Text variant="bodyMedium" color={color.label}>
                    {t('gym.dayStreak', { count: streak.current })}
                  </Text>
                </>
              ) : null}
              {!gymLoading && !gymError && !currentLoading && !currentError ? (
                <Text variant="footnote" color={color.secondaryLabel} style={{ marginLeft: 'auto', flexShrink: 1 }}>
                  {`${t('gym.monthSessions', { count: currentMonthCount })} · ${t('gym.monthFreezes', { count: streak.freezesAvailable })}`}
                </Text>
              ) : null}
            </View>
          </Card>

          {/* The design's month calendar (V7), built from the sessions the server
              returned for this month plus today's, if it was just logged here. */}
          <Card variant="elevated" padded={false} style={{ padding: space.lg }}>
            <GymCalendar
              title={monthTitle(month, today)}
              cells={view.cells}
              summary={summary}
              onPrev={() => pageBy(-1)}
              onNext={() => pageBy(1)}
              canNext={pastMonth != null}
            />
          </Card>

          {/* Today's scheduled workout (renders null when nothing is scheduled). Keyed by
              the day, as My schedule is, so a new one is read afresh. */}
          <TodayCard key={`today-${today}`} />

          {/* The design's showLogCta. This tab only ever shows today, so its "not past" always holds.
              Shown on rest days too: log session opens the library when nothing is planned.
              Disabled until a read says today is not logged: a loading or failed read cannot,
              and the notice above carries Try again. */}
          {!currentStreak(streak).gymLoggedToday ? (
            <GymSessionButton
              logged={false}
              disabled={gymLoading || gymError != null}
              onPress={() => pushOnce('/gym/log-session')}
            />
          ) : null}

          {/* Learned gym habits + muscle focus (both degrade to muted text with no data). */}
          <MuscleChart />
          <MyScheduleCard key={`schedule-${today}`} />
          <GymPatternsCard />

          <SettingsList
            title={t('gym.training')}
            rows={[
              { icon: 'calendar', label: t('gym.mySchedule'), onPress: () => pushOnce('/gym/schedule' as Href) },
              { icon: 'barbell', label: t('gym.myWorkouts'), onPress: () => pushOnce('/gym/templates' as Href) },
              { icon: 'snow', label: t('gym.applyStreakFreeze'), onPress: () => pushOnce('/gym/freeze') },
              { icon: 'time', label: t('gym.sessionHistory'), onPress: () => pushOnce('/gym/history') },
            ]}
          />
        </Animated.View>
      </ScrollView>

      <FloatingHeader />

      {/* The way into Profile, as on Summary (V2). */}
      <ProfileAvatarButton />
    </View>
  );
}
