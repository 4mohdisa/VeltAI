// C13 · My dishes
// Searchable list of the user's saved foods (useSavedFoods). Each row has a
// one-tap + Add that logs straight to today — no scan, AI or edit step. Tapping
// the row opens the shared item edit sheet, where "Delete item" un-saves it.
// A failed load with nothing saved on the device shows ErrorState, not the empty
// copy; a failed refresh over rows already shown keeps them under LoadFailedNotice.
// Reached from the add-menu's "My dishes" card.
import { useMemo, useState, useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/primitives/Icon';

import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { SheetContent } from '@/components/navigation/SheetContent';
import { Card } from '@/components/display/Card';
import { EmptyState } from '@/components/display/EmptyState';
import { ErrorState } from '@/components/display/ErrorState';
import { SkeletonList } from '@/components/display/LoadingSkeleton';
import { SwipeableRow } from '@/components/display/SwipeableRow';
import { TextField } from '@/components/forms/TextField';
import { Pressable } from '@/components/primitives/Pressable';
import { Text } from '@/components/primitives/Text';
import { showToast } from '@/components/display/toastStore';
import { color, layout, radius, space, surface } from '@/lib/design/tokens';
import { formatCalories } from '@/lib/formatting';
import { useSavedFoods, unsaveFood, logMeal, slotForNow } from '@/lib/data';
import { SLOTS, foodItemFromSaved } from '@/lib/data/mappers';
import { openFoodDetail, type DetailItem } from '@/lib/food/detailSubject';
import { entryLimitMessage } from '@/lib/food/entryLimits';
import { formatDecimal } from '@/lib/units';
import { closeOrFallback, usePushOnce } from '@/lib/nav';
import { queueSession, subscribe } from '@/lib/offline/queue';
import type { MealSlot, SavedFood } from '@/lib/mock/data';

const toEditable = (f: SavedFood): DetailItem => ({ id: f.id, ...foodItemFromSaved(f) });

// A search typed by one account belongs to that account: a sign out or a switch of account starts the sheet afresh.
export default function SavedFoodsScreen() {
  const session = useSyncExternalStore(subscribe, queueSession);
  return <SavedFoods key={session} />;
}

function SavedFoods() {
  const { t } = useTranslation();
  // Slot targeting from the food log's per-meal "+" (via the add menu).
  const { slot } = useLocalSearchParams<{ slot?: string }>();
  const targetSlot: MealSlot | null = SLOTS.includes(slot as MealSlot) ? (slot as MealSlot) : null;
  const { data: foods, isLoading: loading, error: loadError, refetch } = useSavedFoods();
  const [query, setQuery] = useState('');
  const loadFailedEmpty = loadError !== null && foods.length === 0;

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return foods;
    return foods.filter((f) => f.name.toLowerCase().includes(q) || f.brand?.toLowerCase().includes(q));
  }, [foods, query]);

  // One-tap add: logs straight to today's slot through the data seam.
  const add = (f: SavedFood) => {
    const item = foodItemFromSaved(f);
    // Saved foods are kept without the per-entry bound, so the server could refuse this log.
    const refused = entryLimitMessage({ ...item, quantity: item.quantityG });
    if (refused) {
      showToast({ message: t(refused), tone: 'error' });
      return;
    }
    logMeal(targetSlot ?? slotForNow(), item, 'manual');
    showToast({ message: t('food.savedAdded', { name: f.name }), tone: 'success' });
  };

  // Editing / un-saving happens in the one shared detail sheet. Once per visit: a quick second
  // tap would stack a second sheet that could log the dish again.
  const { pushOnce } = usePushOnce();
  const openDish = (f: SavedFood) =>
    pushOnce('/food/detail', () =>
      openFoodDetail({ mode: 'saved', item: toEditable(f), ...(targetSlot ? { slot: targetSlot } : {}) }),
    );

  const unsave = (id: string) => {
    unsaveFood(id);
    showToast({ message: t('food.savedRemoved'), tone: 'info' });
  };

  return (
    <SheetContent variant="leading" title={t('food.savedTitle')} onClose={() => closeOrFallback('/(tabs)/food')}>
      <TextField
        placeholder={t('food.savedSearchPlaceholder')}
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
        accessibilityLabel={t('food.savedSearchLabel')}
      />

      {loadError ? (
        loadFailedEmpty ? null : <LoadFailedNotice message={t('food.savedLoadFailed')} onRetry={refetch} />
      ) : null}

      {/* A read again over dishes already held keeps them on screen. */}
      {loading && foods.length === 0 ? (
        <SkeletonList rows={4} />
      ) : loadFailedEmpty ? (
        <ErrorState onRetry={refetch} />
      ) : results.length === 0 ? (
        <EmptyState
          icon={query.trim() ? 'magnifyingglass' : 'bookmark'}
          title={query.trim() ? t('foodLog.noMatches', { query: query.trim() }) : t('food.savedEmptyTitle')}
          message={query.trim() ? t('food.savedEmptySearchMessage') : t('food.savedEmptyMessage')}
        />
      ) : (
        <Card padded={false}>
          {results.map((f, i) => (
            // Swipe-to-delete (Reanimated); tap → edit sheet Delete is the alternative.
            <SwipeableRow
              key={f.id}
              onDelete={() => unsave(f.id)}
              confirmTitle={t('food.unsaveTitle', { name: f.name })}
              confirmMessage={t('food.unsaveMessage')}
              deleteLabel={t('food.unsave')}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.sm,
                  // Opaque so the swipe action stays hidden underneath; the fill
                  // matches the group's tile so the rows read as one surface.
                  backgroundColor: surface.tile,
                  borderTopWidth: i === 0 ? 0 : layout.hairline,
                  borderTopColor: surface.divider,
                }}
              >
                {/* Whole text area opens the edit / un-save sheet. */}
                <Pressable
                  haptic={false}
                  minTapTarget={false}
                  onPress={() => openDish(f)}
                  accessibilityLabel={t('food.savedEditLabel', { name: f.name })}
                  style={{ flex: 1, gap: space.xs, paddingVertical: space.lg, paddingLeft: space.lg }}
                >
                  <Text variant="body" color={color.label}>
                    {f.name}
                  </Text>
                  <Text variant="footnote" color={color.secondaryLabel}>
                    {f.brand ? `${f.brand} · ` : ''}
                    {t('food.savedRowDetail', {
                      grams: formatDecimal(f.servingG, 1),
                      energy: formatCalories(f.calories),
                      protein: formatDecimal(f.protein, 1),
                    })}
                  </Text>
                </Pressable>

                {/* One-tap add — logs straight to today, no edit step. */}
                <Pressable
                  haptic
                  minTapTarget={false}
                  onPress={() => add(f)}
                  accessibilityLabel={t('food.savedAddLabel', { name: f.name })}
                  hitSlop={4}
                  style={{
                    width: space['2xl'],
                    height: space['2xl'],
                    borderRadius: radius.full,
                    backgroundColor: color.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: space.lg,
                  }}
                >
                  <Icon name="add" size={16} color={color.onPrimary} />
                </Pressable>
              </View>
            </SwipeableRow>
          ))}
        </Card>
      )}
    </SheetContent>
  );
}
