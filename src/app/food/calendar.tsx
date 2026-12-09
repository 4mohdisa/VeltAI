// Pick a day — the design's month calendar for the food log (architecture item
// 5). A sheet over the Food tab: month grid, a dot on every day that has food
// logged, and a jump back to today.
//
// The dots come from useLoggedDays, which derives them from the user's own rows.
// A failed fetch shows an error with Retry instead of a dotless month, which
// would claim nothing was logged. Future days are inert — the log records what
// was eaten.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { PixelRatio, StyleSheet, View } from 'react-native';
import Animated, { Easing, interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { ErrorState } from '@/components/display/ErrorState';
import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { SkeletonList } from '@/components/display/LoadingSkeleton';
import { SheetContent } from '@/components/navigation/SheetContent';
import { Icon } from '@/components/primitives/Icon';
import { Pressable } from '@/components/primitives/Pressable';
import { Text } from '@/components/primitives/Text';
import { useFoodStore } from '@/lib/data/foodStore';
import { addMonths, monthGrid, useLoggedDays } from '@/lib/data/foodDays';
import { fromIso } from '@/lib/date/localDate';
import { useLocalDay } from '@/lib/data/useLocalDay';
import { formatMonthYear, formatWeekdayDate } from '@/lib/formatting';
import { useReduceMotion } from '@/lib/design/reduceMotion';
import { closeOrFallback } from '@/lib/nav';
import { queueSession, subscribe } from '@/lib/offline/queue';
import { categoryAccent, color, layout, motion, opacity, radius, ROUNDED_FACE_BY_WEIGHT, space, surface } from '@/lib/design/tokens';

export default function FoodCalendarScreen() {
  const { t } = useTranslation();
  const selectedDate = useFoodStore((s) => s.selectedDate);
  const setSelectedDate = useFoodStore((s) => s.setSelectedDate);
  const today = useLocalDay();
  const followToday = useFoodStore((s) => s.followToday);
  useEffect(followToday, [followToday, today]);
  const { data: loggedDays, isLoading, error, refetch } = useLoggedDays();
  // Held means a read landed here for this account, or a read has settled and this device's
  // own rows put dots on: an empty month a read already showed is not "nothing yet", and the
  // dev seed's dots before any read are not the user's. Another account starts again.
  const [read, setRead] = useState(false);
  if (!read && !isLoading && !error) setRead(true);
  const session = useSyncExternalStore(subscribe, queueSession);
  const [readIn, setReadIn] = useState(session);
  if (readIn !== session) {
    setReadIn(session);
    setRead(false);
  }
  const held = read || (!isLoading && loggedDays.size > 0);
  // The dots run up to today, so a new day is a new read.
  const readOn = useRef(today);
  useEffect(() => {
    if (readOn.current === today) return;
    readOn.current = today;
    refetch();
  }, [today, refetch]);
  // Which month the grid is showing, as any ISO day inside it (null = the selected day's month).
  const [pagedMonth, setPagedMonth] = useState<string | null>(null);
  const month = pagedMonth ?? selectedDate;
  const pageBy = (months: number) => {
    const next = addMonths(month, months);
    setPagedMonth(next.slice(0, 7) === selectedDate.slice(0, 7) ? null : next);
  };

  const pick = (iso: string) => {
    setSelectedDate(iso);
    closeOrFallback('/(tabs)/food');
  };

  const cells = monthGrid(month);
  const monthLabel = formatMonthYear(fromIso(month));
  // Year and month together, as YYYY-MM: nothing after today's month has happened.
  const nextDisabled = month.slice(0, 7) >= today.slice(0, 7);

  // A failed read again over dots already held keeps the month under a notice.
  if (error && !held) {
    return (
      <SheetContent variant="leading" title={t('calendar.title')} onClose={() => closeOrFallback('/(tabs)/food')}>
        <ErrorState title={t('calendar.loadFailedTitle')} message={t('calendar.loadFailedMessage')} onRetry={refetch} />
      </SheetContent>
    );
  }

  // No dots yet would read as nothing logged; a read again over dots already held keeps the month.
  if (isLoading && !held) {
    return (
      <SheetContent variant="leading" title={t('calendar.title')} subtitle={t('calendar.subtitle')} onClose={() => closeOrFallback('/(tabs)/food')}>
        <SkeletonList rows={4} />
      </SheetContent>
    );
  }

  return (
    <SheetContent variant="leading" title={t('calendar.title')} subtitle={t('calendar.subtitle')} onClose={() => closeOrFallback('/(tabs)/food')}>
      {error ? <LoadFailedNotice message={t('calendar.loadFailedMessage')} onRetry={refetch} /> : null}
      <View style={{ marginBottom: -space.xl /* Leaves the 34pt safe-area inset as the design's 34pt bottom. */ }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.sm }}>
          <MonthArrow direction="back" onPress={() => pageBy(-1)} />
          <Text variant="bodyBold" color={color.label} accessibilityRole="header">
            {monthLabel}
          </Text>
          <MonthArrow direction="forward" disabled={nextDisabled} onPress={() => pageBy(1)} />
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', height: 26, gap: 2 }}>
          {t('calendar.weekdayLetters').split('').map((d, i) => (
            <Text
              key={`${d}-${i}`}
              variant="caption"
              color={color.tertiaryLabel}
              style={{ flex: 1, textAlign: 'center' }}
            >
              {d}
            </Text>
          ))}
        </View>
        {/* The design's 2 grid gap: 1 either side of each cell, with the row widened by 1 each side so the edges stay flush. */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 2, marginHorizontal: -1, marginTop: 2, marginBottom: space.lg }}>
          {cells.map((iso, i) => {
            if (!iso) return <View key={`pad-${i}`} style={{ width: `${100 / 7}%`, height: 46 }} />;
            const isSelected = iso === selectedDate;
            const isToday = iso === today;
            const future = iso > today;
            const logged = loggedDays.has(iso);
            return (
              <View key={iso} style={{ width: `${100 / 7}%`, paddingHorizontal: 1 }}>
                <Pressable
                  disabled={future}
                  onPress={() => pick(iso)}
                  haptic={false}
                  minTapTarget={false}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected, disabled: future }}
                  accessibilityLabel={logged ? t('calendar.dayLogged', { date: formatWeekdayDate(fromIso(iso)) }) : formatWeekdayDate(fromIso(iso))}
                  style={{
                    width: '100%',
                    height: 46,
                    borderRadius: radius.full,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 2,
                    // Pressable dims disabled; future days are marked by text colour alone.
                    opacity: opacity.full,
                  }}
                >
                  <DayFill selected={isSelected} restFill={isToday ? color.light2 : 'transparent'} />
                  <Text
                    variant="statSmall"
                    color={isSelected ? color.onPrimary : future ? color.tertiaryLabel : color.label}
                    style={{ fontSize: 15, lineHeight: 19, fontFamily: ROUNDED_FACE_BY_WEIGHT['600'] }}
                  >
                    {fromIso(iso).getDate()}
                  </Text>
                  <View
                    style={{
                      width: space.xs,
                      height: space.xs,
                      borderRadius: radius.full,
                      backgroundColor: logged ? (isSelected ? color.light3 : categoryAccent.calories) : 'transparent',
                    }}
                  />
                </Pressable>
              </View>
            );
          })}
        </View>

        <Pressable
          onPress={() => pick(today)}
          haptic={false}
          minTapTarget={false}
          accessibilityLabel={t('calendar.jumpToToday')}
          style={({ pressed }) => ({
            minHeight: layout.buttonHeight,
            borderRadius: radius.pill,
            backgroundColor: pressed ? surface.tilePressed : surface.tile,
            alignItems: 'center', justifyContent: 'center',
            opacity: opacity.full, // The fill is the design's only press feedback.
          })}
        >
          <Text variant="bodyBold" color={color.label} style={{ fontSize: 16, lineHeight: 21 * PixelRatio.getFontScale() }}>
            {t('calendar.jumpToToday')}
          </Text>
        </Pressable>
      </View>
    </SheetContent>
  );
}

/** A day's background: eases to the selected fill over the design's snap, motion.easing.standard's bezier. */
function DayFill({ selected, restFill }: { selected: boolean; restFill: string }) {
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    const target = selected ? 1 : 0;
    progress.value = reduceMotion
      ? target
      : withTiming(target, { duration: motion.duration.snap, easing: Easing.bezier(0.4, 0, 0.2, 1) });
  }, [selected, reduceMotion, progress]);

  const fillStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], [restFill, color.primary]),
  }));

  return <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: radius.full }, fillStyle]} />;
}

const MONTH_ARROW_SIZE = 40;
const MONTH_ARROW_GLYPH = 15;
const MONTH_ARROW_DISABLED_OPACITY = 0.35;

function MonthArrow({
  direction,
  onPress,
  disabled,
}: {
  direction: 'back' | 'forward';
  onPress: () => void;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      haptic={false}
      // A 44 tap target's minimum size would override the design's 40 tile; the slop keeps the 44 reach.
      minTapTarget={false}
      hitSlop={2}
      accessibilityLabel={direction === 'back' ? t('calendar.previousMonth') : t('calendar.nextMonth')}
      style={({ pressed }) => ({
        width: MONTH_ARROW_SIZE,
        height: MONTH_ARROW_SIZE,
        borderRadius: radius.full,
        backgroundColor: pressed ? surface.tilePressed : surface.tile,
        alignItems: 'center',
        justifyContent: 'center',
        // The fill is the design's only press feedback, so Pressable's dimming is replaced here.
        opacity: disabled ? MONTH_ARROW_DISABLED_OPACITY : opacity.full,
      })}
    >
      <Icon
        name={direction === 'back' ? 'chevron-back' : 'chevron-forward'}
        size={MONTH_ARROW_GLYPH}
        color={color.label}
      />
    </Pressable>
  );
}
