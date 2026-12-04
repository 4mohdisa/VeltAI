// Saved meals list (Task 2) — one card per saved meal with a one-tap [Log now]
// that logs every item into today's current slot. A failed list() with nothing
// loaded yet shows ErrorState with Retry, not the empty copy; with meals shown it
// keeps them under LoadFailedNotice. A failed log() shows an error toast. The list's toast
// goes when the list is left.
// Refetches on focus so a meal logged elsewhere (or a new recipe) stays fresh.
import { useCallback, useRef, useState, useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { Card } from '@/components/display/Card';
import { CardHeaderRow } from '@/components/display/CardHeaderRow';
import { EmptyState } from '@/components/display/EmptyState';
import { ErrorState } from '@/components/display/ErrorState';
import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { SkeletonCard } from '@/components/display';
import { Button } from '@/components/forms';
import { Text } from '@/components/primitives/Text';
import { useToastStore, type ActiveToast, type ToastInput } from '@/components/display/toastStore';
import { accent, color, motion, space } from '@/lib/design/tokens';
import { useReduceMotion } from '@/lib/design/reduceMotion';
import { formatCalories } from '@/lib/formatting';
import { entryLimitMessage } from '@/lib/food/entryLimits';
import { hydrateFoodLog, slotForNow } from '@/lib/data';
import { selectedFoodDate, useFoodStore } from '@/lib/data/foodStore';
import { storeInSession } from '@/lib/data/session';
import { api, type SavedMeal } from '@/lib/api';
import { devWarn } from '@/lib/env';
import { queueSession, subscribe } from '@/lib/offline/queue';

/** "Never logged" / "Last logged today|yesterday|N days ago" from an ISO date. */
function lastLoggedLabel(iso: string | null, t: TFunction): string {
  if (!iso) return t('savedMeals.neverLogged');
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return t('savedMeals.neverLogged');
  const now = new Date();
  // Local calendar dates, compared as UTC so a daylight-saving change can't make a day 23 or 25 hours.
  const days =
    (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) -
      Date.UTC(then.getFullYear(), then.getMonth(), then.getDate())) /
    86_400_000;
  if (days <= 0) return t('savedMeals.lastLoggedToday');
  if (days === 1) return t('savedMeals.lastLoggedYesterday');
  return t('savedMeals.lastLoggedDaysAgo', { count: days });
}

// What is read and logged belongs to the session it was done in: a new one starts afresh,
// and an answer that comes after it counts for nothing.
export function SavedMealsList() {
  const session = useSyncExternalStore(subscribe, queueSession);
  return <SessionMeals key={session} session={session} />;
}

function SessionMeals({ session }: { session: number }) {
  const { t } = useTranslation();
  const reduceMotion = useReduceMotion();
  const [meals, setMeals] = useState<SavedMeal[] | null>(null);
  const [loggingIds, setLoggingIds] = useState<ReadonlySet<string>>(new Set());
  const [isError, setIsError] = useState(false);
  const shownToast = useRef<ActiveToast | null>(null);
  // The meals whose log is on its way: `loggingIds` reaches the buttons only on the next
  // render, so a second press on the same meal in the same moment must not log it again.
  // Per meal, as two different meals may log at once.
  const sending = useRef(new Set<string>());

  const showMealToast = (toast: ToastInput) => {
    useToastStore.getState().show(toast);
    shownToast.current = useToastStore.getState().current;
  };

  // The focus read and the read after a log may answer out of order: only the latest counts.
  const latestLoad = useRef(0);

  const load = useCallback(async () => {
    const thisLoad = ++latestLoad.current;
    try {
      await storeInSession(api.savedMeals.list(), (list) => {
        if (thisLoad !== latestLoad.current) return;
        setMeals(list);
        setIsError(false);
      });
    } catch (e) {
      devWarn('[meals] savedMeals.list failed:', e);
      if (thisLoad !== latestLoad.current) return;
      setIsError(true);
      setMeals((prev) => prev ?? []);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
      // The toast names a meal of this list, so it goes when the list does.
      return () => {
        const { current, dismiss } = useToastStore.getState();
        if (current === shownToast.current) dismiss();
      };
    }, [load]),
  );

  const logNow = async (meal: SavedMeal) => {
    if (sending.current.has(meal.id) || queueSession() !== session) return;
    // Each item is logged as its own entry at its stored size, so each is held to the
    // per-entry bound, and one over it keeps the whole meal from logging.
    const refused = meal.items.map((item) => entryLimitMessage({ ...item, quantity: item.quantity_g })).find(Boolean);
    if (refused) {
      showMealToast({ message: t(refused), tone: 'error' });
      return;
    }
    sending.current.add(meal.id);
    setLoggingIds((ids) => new Set(ids).add(meal.id));
    // Opened by a link, no tab is under this screen to move the day on at midnight.
    useFoodStore.getState().followToday();
    const day = selectedFoodDate();
    try {
      await storeInSession(api.savedMeals.log(meal.id, slotForNow(), day), () => {
        showMealToast({ message: t('savedMeals.logged', { name: meal.name }), tone: 'success' });
        void load();
        // The food log reads a day only when it opens, so the new entries are read in now.
        hydrateFoodLog(day).catch((e: unknown) => devWarn('[meals] food log refresh failed:', e));
      });
    } catch (e) {
      devWarn('[meals] savedMeals.log failed:', e);
      showMealToast({ message: t('savedMeals.logFailed', { name: meal.name }), tone: 'error' });
    } finally {
      sending.current.delete(meal.id);
      setLoggingIds((ids) => new Set([...ids].filter((id) => id !== meal.id)));
    }
  };

  if (meals === null) {
    return (
      <View style={{ gap: space.md }}>
        <SkeletonCard />
        <SkeletonCard />
      </View>
    );
  }

  if (meals.length === 0 && isError) {
    return <ErrorState onRetry={() => void load()} />;
  }

  if (meals.length === 0) {
    return (
      <EmptyState
        icon="bookmark"
        title={t('savedMeals.emptyTitle')}
        message={t('savedMeals.emptyMessage')}
      />
    );
  }

  return (
    <View style={{ gap: space.md }}>
      {isError ? <LoadFailedNotice message={t('errorState.message')} onRetry={() => void load()} /> : null}
      {meals.map((m, i) => (
        <Animated.View
          key={m.id}
          entering={reduceMotion ? undefined : FadeInDown.delay(i * 40).duration(motion.duration.fast)}
        >
          <Card variant="elevated">
            <View style={{ gap: space.sm }}>
              <CardHeaderRow title={m.name} icon="bookmark" tint={accent.turquoise} />
              <Text variant="footnote" color={color.secondaryLabel}>
                {formatCalories(m.total_calories)} · {t('savedMeals.itemCount', { count: m.items.length })}
              </Text>
              <Text variant="caption" color={color.secondaryLabel}>
                {lastLoggedLabel(m.last_logged, t)}
              </Text>
              <View style={{ marginTop: space.sm, alignItems: 'flex-start' }}>
                <Button
                  title={t('savedMeals.logNow')}
                  variant="secondary"
                  fullWidth={false}
                  accessibilityLabel={t('savedMeals.logName', { name: m.name })}
                  loading={loggingIds.has(m.id)}
                  onPress={() => void logNow(m)}
                />
              </View>
            </View>
          </Card>
        </Animated.View>
      ))}
    </View>
  );
}
