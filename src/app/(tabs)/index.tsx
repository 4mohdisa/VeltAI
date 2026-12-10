// B1 · Dashboard (home) — the design file's "Summary" page.
// A grey page of white elevated cards under a floating blurred header:
//   1. Title block: today's date as an eyebrow, "Summary", then the streak line.
//   2. The design's cards (V16): Energy balance, This week, Workouts, Macros.
//   3. The one-tap gym card (a logged conflict), the AI brief and today's plan.
// The scroll deliberately runs under the status bar (no top safe-area edge) so
// the FloatingHeader has something to blur — same treatment as Screen's
// 'floating' variant, hand-rolled here because this screen owns its own scroll.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/display/Card';
import { CardHeaderRow } from '@/components/display/CardHeaderRow';
import { Pressable } from '@/components/primitives/Pressable';
import { Text } from '@/components/primitives/Text';
import { StreakFlame } from '@/components/display/StreakFlame';
import { MacroTargetRows } from '@/components/domain/MacroBars';
import { WeekEnergyCard } from '@/components/domain/WeekEnergyCard';
import { WorkoutsWeekCard } from '@/components/domain/WorkoutsWeekCard';
import { GymStatusCard } from '@/components/domain/GymStatusCard';
import { MorningBriefCard } from '@/components/ai';
import { EnergyBalanceCard } from '@/components/domain/EnergyBalanceCard';
import { FloatingHeader } from '@/components/navigation/FloatingHeader';
import { ProfileAvatarButton } from '@/components/navigation/ProfileAvatarButton';
import { PendingSyncBanner } from '@/components/display/PendingSyncBanner';
import { BillingProblemBanner } from '@/components/display/BillingProblemBanner';
import { Skeleton } from '@/components/display';
import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { showToast } from '@/components/display/toastStore';
import { categoryAccent, color, space, surface } from '@/lib/design/tokens';
import { useUnitPreferences } from '@/lib/settings/store';
import { formatEnergy } from '@/lib/units';
import { formatWeekdayDate } from '@/lib/formatting';
import { useDashboard, useFibreConsumed, logGymSession } from '@/lib/data';
import { fromIso } from '@/lib/date/localDate';
import { useFoodStore } from '@/lib/data/foodStore';
import { currentStreak, useGymStore } from '@/lib/data/gymStore';
import { useEnergyWeek } from '@/lib/data/energy';
import { queueAccount, queueSession, subscribe } from '@/lib/offline/queue';
import type { WeeklyEnergyBalance } from '@/lib/types';
import { useGymRange } from '@/lib/data/gymRange';
import { todayRow, workoutsWeek } from '@/lib/data/summaryCards';
import { useLocalDay } from '@/lib/data/useLocalDay';
import { usePushOnce } from '@/lib/nav';

/** Four macro rows' worth of height, so the loading block does not resize the
 *  card when the real rows arrive. */
const MACRO_ROWS_H = 168;

export default function DashboardScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const energyUnit = useUnitPreferences().energy;
  const today = useLocalDay();
  const followToday = useFoodStore((s) => s.followToday);
  useEffect(followToday, [followToday, today]);
  const {
    data: { streak, macros: storeMacros, plan },
    foodLoading,
    foodError,
    refetchFood,
    gymLoading,
    gymError,
    refetchGym,
    refetch,
  } = useDashboard();
  // null when nothing logged today came from a source that carries fibre.
  const storeFibre = useFibreConsumed();
  const gymLogged = currentStreak(streak).gymLoggedToday;
  // A read again over a streak or macros a read already landed keeps them on screen.
  const [gymRead, setGymRead] = useState(false);
  if (!gymRead && !gymLoading && !gymError) setGymRead(true);
  const [foodRead, setFoodRead] = useState(false);
  if (!foodRead && !foodLoading && !foodError) setFoodRead(true);
  // Another account starts again: what the stores hold until its own reads land is not its own.
  const account = useSyncExternalStore(subscribe, queueAccount);
  const [readAs, setReadAs] = useState(account);
  if (readAs !== account) {
    setReadAs(account);
    setGymRead(false);
    setFoodRead(false);
  }
  const streakPending = gymLoading && !gymRead;
  const macrosPending = foodLoading && !foodRead;
  // Past midnight the food store already holds the new day (zeros) while that day's read
  // is in flight. The macro rows keep what the last read showed until the new one lands.
  // A read seen running now is today's; a settled read for today is what gets held.
  const [foodReadFor, setFoodReadFor] = useState(today);
  if (foodLoading && foodReadFor !== today) setFoodReadFor(today);
  const [heldFood, setHeldFood] = useState<{ day: string; macros: typeof storeMacros; fibre: number | null } | null>(null);
  if (
    !foodLoading &&
    !foodError &&
    foodReadFor === today &&
    (heldFood?.day !== today || heldFood.macros !== storeMacros || heldFood.fibre !== storeFibre)
  ) {
    setHeldFood({ day: today, macros: storeMacros, fibre: storeFibre });
  }
  const { macros, fibre: fibreConsumed } =
    heldFood && heldFood.day !== today ? heldFood : { macros: storeMacros, fibre: storeFibre };
  // Real logged duration for today (undefined until logged — card renders without it).
  const todayDurationMin = useGymStore((s) => s.sessions.find((x) => x.day === today)?.durationMin);
  const [refreshing, setRefreshing] = useState(false);
  // One push per visit, whichever card is tapped: a quick second tap would open its screen
  // twice. Coming back to Summary arms it again.
  const { pushOnce } = usePushOnce();
  const nextMeal = plan.find((p) => p.kind === 'meal');
  // V16 data: one 7-day energy window feeds Energy balance (today = its last
  // day) and This week; the last 7 days of sessions feed Workouts. A failed read
  // is an error state on the card, never a zero.
  const { week, loading: weekLoading, refetch: refetchWeek } = useEnergyWeek(today);
  // The last week a read landed, the day it was read for and the account it belongs to. Both
  // energy cards draw from it, so they keep their content through a read again, a refresh
  // that fails, and the read of a new day. A new day's read that fails lets it go.
  const session = useSyncExternalStore(subscribe, queueSession);
  const [heldWeek, setHeldWeek] = useState<{ session: number; week: WeeklyEnergyBalance; day: string } | null>(null);
  if (heldWeek != null && heldWeek.session !== session) setHeldWeek(null);
  else if (week != null && heldWeek?.week !== week) setHeldWeek({ session, week, day: today });
  else if (week == null && !weekLoading && heldWeek != null && heldWeek.day !== today) setHeldWeek(null);
  const weekError = !weekLoading && week == null && heldWeek == null;
  const weekPending = weekLoading && heldWeek == null;
  const gymWeek = useGymRange(7, today);
  const { refetch: refetchGymWeek } = gymWeek;
  const reload = useCallback(() => {
    refetch();
    refetchWeek();
    refetchGymWeek();
  }, [refetch, refetchWeek, refetchGymWeek]);
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    reload();
    setTimeout(() => setRefreshing(false), 800);
  }, [reload]);
  // Every card is about today, so a new day is a new read.
  const readOn = useRef(today);
  useEffect(() => {
    if (readOn.current === today) return;
    readOn.current = today;
    reload();
  }, [today, reload]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: surface.backgroundAlt }} edges={[]}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + space.md,
          paddingHorizontal: space.lg,
          gap: 14,
          paddingBottom: 158,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.black} />}
      >
        {/* Title block — eyebrow (the device's date), large title, streak line. */}
        <View style={{ gap: 2, paddingHorizontal: space.xs, paddingBottom: 6 }}>
          <Text
            variant="label"
            color={color.secondaryLabel}
            style={{ textTransform: 'uppercase', letterSpacing: 1.1 }}
          >
            {formatWeekdayDate(fromIso(today))}
          </Text>
          <Text variant="title1" color={color.label} accessibilityRole="header" style={{ paddingRight: 52, letterSpacing: -0.6 }}>
            {t('dashboard.summaryTitle')}
          </Text>
          {/* The streak is the only progression mechanic; the flame is the one
              tinted thing in the header (energy family). */}
          {gymError ? (
            // The read FAILED, so the store's number is whatever was already
            // there — not this user's current streak. Say so instead of printing it.
            // While it reads again the notice stays, with a spinner in place of Try again.
            <LoadFailedNotice
              busy={gymLoading}
              message={t(gymLoading ? 'dashboard.streakLoading' : 'dashboard.streakLoadError')}
              onRetry={refetchGym}
              style={{ marginTop: space.xs }}
            />
          ) : streakPending ? (
            // The store still holds its seed (13 days in dev, 0 in release) until
            // the read lands. Showing that as the user's streak was the bug.
            <View style={{ paddingTop: space.xs }} accessibilityLabel={t('dashboard.streakLoading')}>
              <Skeleton width={96} height={16} />
            </View>
          ) : (
            <Pressable
              onPress={() => pushOnce('/gym/streak')}
              haptic={false}
              minTapTarget={false}
              accessibilityLabel={t('dashboard.dayStreak', { count: streak.current })}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 6 }}
            >
              <StreakFlame size={14} active={streak.current > 0} />
              <Text variant="footnote" color={color.secondaryLabel}>
                {t('dashboard.dayStreak', { count: streak.current })}
              </Text>
            </Pressable>
          )}
        </View>

        {/* Payment problem (store grace period) — renders null for every other state. */}
        <BillingProblemBanner />

        {/* Offline queue indicator — renders null when nothing is pending. */}
        <PendingSyncBanner />

        {/* V16 — the design's cards in the design's order: Energy balance →
            This week → Workouts → Macros. The design's Steps card sits between
            This week and Workouts; there is no step data anywhere in the app, so
            it is not built rather than filled. Energy balance and This week share
            ONE 7-day energy read (today is its last day). */}
        <EnergyBalanceCard day={todayRow(heldWeek?.week.days, heldWeek?.day ?? today)} loading={weekPending} error={weekError} energyUnit={energyUnit} />
        <WeekEnergyCard days={heldWeek?.week.days ?? []} loading={weekPending} error={weekError} energyUnit={energyUnit} />
        <WorkoutsWeekCard week={workoutsWeek(gymWeek.sessions, today)} loading={gymWeek.loading} error={gymWeek.error} />

        <Card
          variant="elevated"
          onPress={() => pushOnce('/dashboard/nutrition')}
          accessibilityLabel={t('dashboard.macrosCardLabel')}
        >
          <View style={{ gap: space.lg }}>
            <CardHeaderRow
              title={t('nutrition.macrosTitle')}
              icon="circle.grid.2x2.fill"
              tint={categoryAccent.protein}
              scope={t('foodLog.today')}
              chevron
            />
            {foodError ? (
              <LoadFailedNotice busy={foodLoading} message={t('nutrition.macrosLoadFailed')} onRetry={refetchFood} />
            ) : macrosPending ? (
              // Same rule as the streak: the food store's seed is not today's food.
              <Skeleton width="100%" height={MACRO_ROWS_H} />
            ) : (
              <MacroTargetRows
                rows={[
                  { label: t('nutrition.protein'), macroKey: 'Protein', consumed: macros.protein.consumed, target: macros.protein.target },
                  { label: t('nutrition.carbs'), macroKey: 'Carbs', consumed: macros.carbs.consumed, target: macros.carbs.target },
                  { label: t('nutrition.fat'), macroKey: 'Fat', consumed: macros.fat.consumed, target: macros.fat.target },
                  // Fibre is real where the source carried one (item 6); null — the
                  // row's "Not tracked" — only when nothing logged today has a figure.
                  { label: t('nutrition.fibre'), macroKey: 'Fibre', consumed: fibreConsumed, target: macros.fibre.target },
                ]}
              />
            )}
          </View>
        </Card>

        {/* CONFLICT (V16, DECISIONS.md): the design has no gym card on Summary,
            but this card's button is the app's ONLY one-tap session log — the Gym
            tab and the + menu both open the full log sheet. Removing it would
            silently degrade the feature, so it stays, below the design's cards.
            Same rule as the streak: until the first read lands, the gym store
            still holds its seed, so the card is not shown. A failed read cannot
            say whether today is logged, so it never offers a second log. */}
        {gymError ? (
          <LoadFailedNotice busy={gymLoading} message={t('gym.loadFailed')} onRetry={refetchGym} />
        ) : streakPending ? null : (
          <GymStatusCard
            logged={gymLogged}
            durationMin={todayDurationMin}
            onLog={() => {
              logGymSession();
              showToast({ message: t('dashboard.gymLoggedToast'), tone: 'success' });
            }}
          />
        )}

        {/* AI morning brief — renders null when there's none. */}
        <MorningBriefCard />

        {/* AI plan. Only rendered once there IS a plan: the card used to show a
            hardcoded gym time and bedtime ('18:00' / '22:30') as if they were
            the user's own schedule, which nothing computes and Lume does not
            track. No plan → no card, rather than a confident fiction. */}
        {plan.length > 0 ? (
          <Card
            variant="elevated"
            onPress={() => pushOnce('/dashboard/plan')}
            accessibilityLabel={t('dashboard.planCardLabel')}
          >
            <View style={{ gap: space.md }}>
              {/* "AI" stays in the scope slot: the sparkles glyph alone is not a
                  disclosure that this content is generated. */}
              <CardHeaderRow
                title={t('dashboard.todaysPlan')}
                icon="sparkles"
                tint={categoryAccent.ai}
                scope={t('dashboard.planCardScope')}
                chevron
              />
              {nextMeal ? (
                <Text variant="callout" color={color.secondaryLabel}>
                  {t('dashboard.next', {
                    title: nextMeal.title,
                    time: nextMeal.time,
                    energy: formatEnergy(nextMeal.targetKcal ?? 0, energyUnit),
                  })}
                </Text>
              ) : null}
            </View>
          </Card>
        ) : null}
      </ScrollView>

      {/* Blurred strip the title scrolls under. Absolute sibling, above the
          scroll, pointer-events none. */}
      <FloatingHeader />

      {/* The way into Profile — the same control Food and Gym float (V2). */}
      <ProfileAvatarButton />
    </SafeAreaView>
  );
}
