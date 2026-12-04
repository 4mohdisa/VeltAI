// Recipes list (Task 3) — one card per recipe (per-serving kcal + servings), with
// a [Log] that opens a "how many servings?" sheet before logging into today's
// current slot. A failed list() with nothing loaded yet shows ErrorState with Retry,
// not the empty copy; with recipes shown it keeps them under LoadFailedNotice.
// Refetches on focus so a recipe created on /food/new-recipe shows up on return.
// `onNew` is wired by the parent screen.
import { useCallback, useRef, useState, useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { BottomSheet } from '@/components/navigation/BottomSheet';
import { Card } from '@/components/display/Card';
import { CardHeaderRow } from '@/components/display/CardHeaderRow';
import { EmptyState } from '@/components/display/EmptyState';
import { ErrorState } from '@/components/display/ErrorState';
import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { SkeletonCard } from '@/components/display';
import { Button, Stepper } from '@/components/forms';
import { Text } from '@/components/primitives/Text';
import { useToastStore, type ActiveToast, type ToastInput } from '@/components/display/toastStore';
import { accent, color, motion, space } from '@/lib/design/tokens';
import { useReduceMotion } from '@/lib/design/reduceMotion';
import { hydrateFoodLog, recipeLogEntryLimitMessage, slotForNow } from '@/lib/data';
import { selectedFoodDate, useFoodStore } from '@/lib/data/foodStore';
import { storeInSession } from '@/lib/data/session';
import { api, type Recipe } from '@/lib/api';
import { devWarn } from '@/lib/env';
import { formatNumber } from '@/lib/formatting';
import { formatDecimal } from '@/lib/units';
import { queueSession, subscribe } from '@/lib/offline/queue';

// What is read and opened belongs to the session it was done in: a new one starts afresh,
// and an answer that comes after it counts for nothing.
export function RecipesList({ onNew }: { onNew: () => void }) {
  const session = useSyncExternalStore(subscribe, queueSession);
  return <SessionRecipes key={session} session={session} onNew={onNew} />;
}

function SessionRecipes({ session, onNew }: { session: ReturnType<typeof queueSession>; onNew: () => void }) {
  const { t } = useTranslation();
  const reduceMotion = useReduceMotion();
  const [recipes, setRecipes] = useState<Recipe[] | null>(null);
  const [sheetFor, setSheetFor] = useState<Recipe | null>(null);
  const [servings, setServings] = useState(1);
  const [logging, setLogging] = useState(false);
  const [isError, setIsError] = useState(false);
  const shownToast = useRef<ActiveToast | null>(null);
  // Set from the first press until its log ends: `logging` reaches the button only on the
  // next render, so a second press in the same moment must not log the recipe again.
  const sending = useRef(false);

  const showRecipeToast = (toast: ToastInput) => {
    useToastStore.getState().show(toast);
    shownToast.current = useToastStore.getState().current;
  };

  // The focus read and the read after a log may answer out of order: only the latest counts.
  const latestLoad = useRef(0);

  const load = useCallback(async () => {
    const thisLoad = ++latestLoad.current;
    try {
      await storeInSession(api.recipes.list(), (list) => {
        if (thisLoad !== latestLoad.current) return;
        setRecipes(list);
        setIsError(false);
      });
    } catch (e) {
      devWarn('[meals] recipes.list failed:', e);
      if (thisLoad !== latestLoad.current) return;
      setIsError(true);
      setRecipes((prev) => prev ?? []);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
      // The toast names a recipe of this list, so it goes when the list does.
      return () => {
        const { current, dismiss } = useToastStore.getState();
        if (current === shownToast.current) dismiss();
      };
    }, [load]),
  );

  const openLog = (r: Recipe) => {
    setServings(1);
    setSheetFor(r);
  };

  const confirmLog = async () => {
    if (!sheetFor || sending.current || queueSession() !== session) return;
    const refused = recipeLogEntryLimitMessage(sheetFor, servings);
    if (refused) {
      showRecipeToast({ message: t(refused), tone: 'error' });
      return;
    }
    sending.current = true;
    setLogging(true);
    // Opened by a link, no tab is under this screen to move the day on at midnight.
    useFoodStore.getState().followToday();
    const day = selectedFoodDate();
    try {
      await storeInSession(api.recipes.log(sheetFor.id, servings, slotForNow(), day), () => {
        showRecipeToast({
          message: t('recipesList.logged', { servings: formatDecimal(servings, 1), name: sheetFor.name }),
          tone: 'success',
        });
        setSheetFor(null);
        void load();
        // The food log reads a day only when it opens, so the new entries are read in now.
        hydrateFoodLog(day).catch((e: unknown) => devWarn('[meals] food log refresh failed:', e));
      });
    } catch (e) {
      devWarn('[meals] recipes.log failed:', e);
      showRecipeToast({ message: t('savedMeals.logFailed', { name: sheetFor.name }), tone: 'error' });
    } finally {
      sending.current = false;
      setLogging(false);
    }
  };

  if (recipes === null) {
    return (
      <View style={{ gap: space.md }}>
        <SkeletonCard />
        <SkeletonCard />
      </View>
    );
  }

  if (recipes.length === 0 && isError) {
    return <ErrorState onRetry={() => void load()} />;
  }

  if (recipes.length === 0) {
    return (
      <EmptyState
        icon="restaurant"
        title={t('recipesList.emptyTitle')}
        message={t('recipesList.emptyMessage')}
        actionLabel={t('recipesList.newRecipe')}
        onAction={onNew}
      />
    );
  }

  return (
    <>
      <View style={{ gap: space.md }}>
        {isError ? <LoadFailedNotice message={t('errorState.message')} onRetry={() => void load()} /> : null}
        {recipes.map((r, i) => (
          <Animated.View
            key={r.id}
            entering={reduceMotion ? undefined : FadeInDown.delay(i * 40).duration(motion.duration.fast)}
          >
            <Card variant="elevated">
              <View style={{ gap: space.sm }}>
                <CardHeaderRow title={r.name} icon="restaurant" tint={accent.yellow} />
                <Text variant="footnote" color={color.secondaryLabel}>
                  {t('recipesList.perServing', {
                    kcal: formatNumber(r.total_calories / Math.max(1, r.serving_count)),
                    count: r.serving_count,
                  })}
                </Text>
                <View style={{ marginTop: space.sm, alignItems: 'flex-start' }}>
                  <Button
                    title={t('recipesList.log')}
                    variant="secondary"
                    fullWidth={false}
                    accessibilityLabel={t('recipesList.logName', { name: r.name })}
                    onPress={() => openLog(r)}
                  />
                </View>
              </View>
            </Card>
          </Animated.View>
        ))}
      </View>

      <BottomSheet
        visible={sheetFor !== null}
        // A log in flight keeps its sheet: it closes itself when the log lands.
        onClose={() => {
          if (!sending.current) setSheetFor(null);
        }}
        title={sheetFor ? t('recipesList.logName', { name: sheetFor.name }) : undefined}
      >
        <Stepper
          label={t('recipesList.servingsLabel')}
          value={servings}
          min={0.5}
          max={20}
          step={0.5}
          onChange={setServings}
          formatValue={(v) => formatDecimal(v, 1)}
        />
        <Button title={t('recipesList.log')} loading={logging} onPress={() => void confirmLog()} />
      </BottomSheet>
    </>
  );
}
