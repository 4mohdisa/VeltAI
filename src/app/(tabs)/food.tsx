// C1 · Food log (default)
// A native iOS sectioned list (SectionList): one section per meal slot
// (Breakfast/Lunch/Dinner/Snacks) with a header showing the meal + its calorie
// subtotal, and the logged foods as rows (name + macros left, calories right,
// hairline separators, rounded inset group). Tapping a row opens the shared food
// detail sheet; the section's + adds to that meal. A search bar pins above the list;
// the solid black + FAB floats clear of the tab bar.
//
// Design-file pass (DECISIONS.md): the page is a `surface.backgroundAlt` zone
// with a blurred floating header strip, an eyebrow + large title inside the
// scroll, a calories card at the top, and each meal's rows grouped as a WHITE
// elevated card. A logged row and a search result open the same detail sheet
// (architecture item 4).
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Alert, RefreshControl, SectionList, View, type TextInput } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/primitives/Icon';
import { AnomalyBanner } from '@/components/ai';

import { Text } from '@/components/primitives/Text';
import { Pressable } from '@/components/primitives/Pressable';
import { Card } from '@/components/display/Card';
import { CardHeaderRow } from '@/components/display/CardHeaderRow';
import { FloatingHeader } from '@/components/navigation/FloatingHeader';
import { ProfileAvatarButton } from '@/components/navigation/ProfileAvatarButton';
import { EmptyState } from '@/components/display/EmptyState';
import { ErrorState } from '@/components/display/ErrorState';
import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { PendingSyncBanner } from '@/components/display/PendingSyncBanner';
import { Skeleton, SkeletonList } from '@/components/display/LoadingSkeleton';
import { ProgressBar } from '@/components/display/ProgressBar';
import { SwipeableRow } from '@/components/display/SwipeableRow';
import { TextField } from '@/components/forms/TextField';
import { ScanReviewCard, type ReviewItem } from '@/components/food/scan/ScanReviewCard';
import { ScanFailedCard } from '@/components/food/scan/ScanFailedCard';
import { ScanFeedbackPrompt } from '@/components/food/scan/ScanFeedbackPrompt';
import { showToast } from '@/components/display/toastStore';
import { accent, categoryAccent, color, layout, motion, opacity, radius, shadow, space, surface } from '@/lib/design/tokens';
import { useLargeText } from '@/lib/design/dynamicType';
import { useReduceMotion } from '@/lib/design/reduceMotion';
import { haptics } from '@/lib/haptics';
import { formatCalories, formatNumber, formatWeekdayDate } from '@/lib/formatting';
import { NO_GOALS, useUnitPreferences } from '@/lib/settings/store';
import { formatEnergy, kcalToDisplay, spokenEnergy } from '@/lib/units';
import {
  useFoodLog,
  useFoodSearch,
  useGoals,
  editFoodItem,
  deleteFoodItem,
  saveScannedItem,
  scanEntryLimitMessage,
  discardScannedItem,
  submitScanFeedback,
  logMeal,
  slotFromParam,
  type StoredMeal,
} from '@/lib/data';
import { subscribeToFoodLogStatus } from '@/lib/data/realtime';
import { countsInTotals, findFoodItem, useFoodStore } from '@/lib/data/foodStore';
import type { FoodSearchHit } from '@/lib/data/mappers';
import type { FoodPer100 } from '@/lib/food/barcode';
import { useLoggedDays } from '@/lib/data/foodDays';
import { fromIso } from '@/lib/date/localDate';
import { useLocalDay } from '@/lib/data/useLocalDay';
import { WeekStrip } from '@/components/food/WeekStrip';
import { figureText, isKnownFigure, openFoodDetail, useDetailSubject, type DetailItem } from '@/lib/food/detailSubject';
import { entryLimitMessage } from '@/lib/food/entryLimits';
import { searchErrorKey } from '@/lib/food/searchError';
import { useInsights } from '@/lib/data/aiBrain';
import { aiConsentChanges, hasAiConsent, subscribeAiConsent } from '@/lib/ai/consent';
import { queueSession, subscribe } from '@/lib/offline/queue';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import type { DietaryRequirement, ScanFeedbackRating, ScanItemStatus } from '@/lib/types';
import type { MealSlot } from '@/lib/mock/data';
import { mealSlotName } from '@/lib/mealSlotName';
import { usePushOnce } from '@/lib/nav';

const SLOTS: MealSlot[] = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

/** The search catalog is priced per 100 g, so a one-tap add logs exactly that —
 *  the same default serving the detail sheet seeds a search result with. */
const SEARCH_DEFAULT_G = 100;

/** A hit's figures per 100 g. An API hit's per100 keeps an unknown figure null; its flat fields
 *  read 0. A catalog result has no per100, and a macro it does not carry logs as 0 (the local dev
 *  catalog carries calories only). */
const per100Of = (food: FoodSearchHit): FoodPer100 =>
  food.per100 ?? { calories: food.kcalPer100, protein: food.protein ?? 0, carbs: food.carbs ?? 0, fat: food.fat ?? 0 };

// Each meal slot gets its own glyph colour, as the design file does. Functional
// use only: the dot is the section's category marker — nothing else on the card
// is tinted (tokens.ts colour rule).
const SLOT_TINT: Record<MealSlot, string> = {
  Breakfast: accent.yellow,
  Lunch: accent.green,
  Dinner: accent.blue,
  Snacks: accent.turquoise,
};

// The white elevated group a meal's rows sit in: one card per meal, `radius.xl`
// on the outer corners only, so consecutive rows read as a single surface on the
// grey page. `first`/`last` come from the row's index in its section.
function groupSurface(first: boolean, last: boolean) {
  return {
    backgroundColor: surface.cardElevated,
    borderTopLeftRadius: first ? radius.xl : 0,
    borderTopRightRadius: first ? radius.xl : 0,
    borderBottomLeftRadius: last ? radius.xl : 0,
    borderBottomRightRadius: last ? radius.xl : 0,
    ...shadow.sm,
  };
}

// Hairline between rows inside a group — a fill, inset under the text.
function GroupSeparator() {
  return (
    <View
      style={{
        position: 'absolute',
        left: space.lg,
        right: 0,
        top: 0,
        height: layout.hairline,
        backgroundColor: surface.divider,
      }}
    />
  );
}

type FoodRow = DetailItem & {
  pending?: boolean;
  status?: ScanItemStatus;
  confidence?: number;
  scanSessionId?: string;
  estimatedWeightG?: number;
};

// Dietary-conflict keywords per requirement (Task 5). Client-side only: the
// search response carries no cuisine-match / dietary flag, so we can only warn
// on obvious name conflicts. The positive "in your library ✓" badge is
// deliberately OMITTED — the backend returns no library-match flag and the
// client has no library data to check against.
const CONFLICT_KEYWORDS: Partial<Record<DietaryRequirement, string[]>> = {
  halal: ['pork', 'bacon', 'ham'],
  vegan: ['meat', 'chicken', 'beef', 'fish', 'egg', 'milk', 'cheese'],
  vegetarian: ['meat', 'chicken', 'beef', 'fish', 'pork'],
  gluten_free: ['bread', 'pasta', 'wheat', 'noodle'],
};

function dietaryConflict(name: string, reqs: DietaryRequirement[]): DietaryRequirement | null {
  const n = name.toLowerCase();
  for (const req of reqs) {
    const kws = CONFLICT_KEYWORDS[req];
    if (kws && kws.some((k) => n.includes(k))) return req;
  }
  return null;
}
type MealSection = { slot: MealSlot; subtotal: number; data: FoodRow[] };
/** The day's macro grams; fibre is null when no counted row carries a fibre figure. */
type CardMacros = { protein: number; carbs: number; fat: number; fibre: number | null };

// The one SectionList renders two kinds of section: the meal slots (normal log)
// and, while searching, a single results section. Branch on `kind` to render.
type ListRow = FoodRow | FoodSearchHit;
type ListSection =
  | { kind: 'meal'; slot: MealSlot; subtotal: number; data: FoodRow[] }
  | { kind: 'result'; data: FoodSearchHit[] };

// Group the store's meals into one section per canonical slot (rows carry the
// store item id so edits/deletes/pending map straight back through the seam).
function buildSections(meals: StoredMeal[]): MealSection[] {
  const bySlot: Record<MealSlot, FoodRow[]> = { Breakfast: [], Lunch: [], Dinner: [], Snacks: [] };
  for (const meal of meals) {
    for (const it of meal.items) {
      // 'ready' rows live in the ScanReviewCard header, not the meal list.
      if (it.status === 'ready') continue;
      bySlot[meal.slot].push({
        id: it.id,
        name: it.name,
        quantityG: it.quantityG,
        calories: it.calories,
        protein: it.protein,
        carbs: it.carbs,
        fat: it.fat,
        ...(it.fibre != null ? { fibre: it.fibre } : {}),
        version: it.version,
        pending: it.pending,
        // A pending (unresolved) row renders as 'analyzing'.
        status: it.status ?? (it.pending ? 'analyzing' : undefined),
        confidence: it.confidence,
        scanSessionId: it.scanSessionId,
        estimatedWeightG: it.estimatedWeightG,
      });
    }
  }
  return SLOTS.map((slot) => ({
    slot,
    data: bySlot[slot],
    // A failed scan stays in the list, muted, but adds to no total (countsInTotals).
    subtotal: bySlot[slot].filter(countsInTotals).reduce((s, i) => s + i.calories, 0),
  }));
}


export default function FoodLogScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const energyUnit = useUnitPreferences().energy;
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  // A logged row used to appear/disappear with the array splice alone — no
  // enter when logMeal() adds one, no exit when deleteFoodItem() removes one.
  // Same duration token the tab bar's "+" rotation and the root stack's push
  // use (motion.duration.snap); Reduce Motion drops the vertical slide and
  // keeps only the fade (HIG §7.3), same rule AddMenu follows.
  const session = useSyncExternalStore(subscribe, queueSession);
  const reduceMotion = useReduceMotion();
  const rowEntering = reduceMotion ? FadeIn.duration(motion.duration.snap) : FadeInDown.duration(motion.duration.snap);
  const rowExiting = reduceMotion ? FadeOut.duration(motion.duration.snap) : FadeOutUp.duration(motion.duration.snap);
  // The Add sheet's "Search foods" tile routes here with ?focus=search. The
  // design opens search on a focused input rather than one the user must tap.
  // From a meal's "Add to dinner" it also carries ?slot, the meal a search log goes to.
  const { focus, slot } = useLocalSearchParams<{ focus?: string; slot?: string }>();
  const searchRef = useRef<TextInput>(null);

  // Data seam — reactive meals + first-load slot. Edits go through the mutations.
  // The day on screen. useFoodLog() follows the store's selection, so switching
  // days re-reads (and hydrates) that day rather than today.
  const selectedDate = useFoodStore((st) => st.selectedDate);
  const today = useLocalDay();
  const isPastDay = selectedDate < today;
  const setSelectedDate = useFoodStore((st) => st.setSelectedDate);
  const followToday = useFoodStore((st) => st.followToday);
  useEffect(followToday, [followToday, today]);
  const { data: loggedDays, error: loggedDaysError, refetch: refetchDays } = useLoggedDays();
  const { data: meals, isLoading: loading, error, refetch } = useFoodLog();
  const loadError = !!error;
  const sections = useMemo(() => buildSections(meals), [meals]);

  const total = sections.reduce((sum, s) => sum + s.subtotal, 0);
  const itemCount = sections.reduce((n, s) => n + s.data.length, 0);
  // Day macro totals for the calories card — summed off the SAME rows the list
  // renders, by the same rule as the subtotals, so nothing here is a second source
  // of truth. (A row from a source without a fibre figure adds nothing to that
  // total, and with no such row at all fibre is unknown, as on Summary and Nutrition.
  // No goal ring / "left today" number — the calorie goal is not read on this screen.)
  const macroTotals = useMemo(
    () =>
      sections.reduce<CardMacros>(
        (a, s) =>
          s.data.filter(countsInTotals).reduce(
            (b, i) => ({
              protein: b.protein + i.protein,
              carbs: b.carbs + i.carbs,
              fat: b.fat + i.fat,
              fibre: i.fibre != null ? (b.fibre ?? 0) + i.fibre : b.fibre,
            }),
            a,
          ),
        { protein: 0, carbs: 0, fat: 0, fibre: null },
      ),
    [sections],
  );

  const searching = query.trim().length > 0;
  const { results, isLoading: searchLoading, error: searchError, refetch: retrySearch } = useFoodSearch(query);
  const dietaryReqs = useOnboardingStore((s) => s.dietary_requirements);

  // Scanned rows awaiting review ('ready') / that failed to analyse ('failed') —
  // derived off the same store the log reads. Ready rows drive the review card;
  // failed rows drive the failed card (they still show as muted rows in-list).
  const readyItems = useMemo<ReviewItem[]>(
    () =>
      meals.flatMap((m) =>
        m.items
          .filter((it) => it.status === 'ready')
          .map((it) => ({
            id: it.id,
            name: it.name,
            estimatedWeightG: it.estimatedWeightG ?? it.quantityG,
            weightG: it.quantityG,
            confidence: Math.round((it.confidence ?? 0) * 100), // store keeps 0..1
            scanSessionId: it.scanSessionId ?? '',
            calories: it.calories,
            protein: it.protein,
            carbs: it.carbs,
            fat: it.fat,
            angleAgreement: it.angleAgreement,
            needsConfirmation: it.needsConfirmation,
            reconciliationNote: it.reconciliationNote,
            alternateWeightG: it.alternateWeightG,
            matchedMealName: it.matchedMealName,
            matchedMealWeightG: it.matchedMealWeightG,
            confidenceLabel: it.confidenceLabel,
            confidenceFactors: it.confidenceFactors,
          })),
      ),
    [meals],
  );
  const failedIds = useMemo(
    () => meals.flatMap((m) => m.items.filter((it) => it.status === 'failed').map((it) => it.id)),
    [meals],
  );

  // The scan session to rate after a save; null hides the feedback prompt.
  const [feedbackSession, setFeedbackSession] = useState<string | null>(null);

  // Realtime seam (Task 7d) — wired for when Supabase lands; a no-op unsubscribe
  // today. Cleaning up on unmount keeps the call site honest.
  useEffect(() => subscribeToFoodLogStatus(null, () => {}), []);

  useEffect(() => {
    if (focus !== 'search') return;
    searchRef.current?.focus();
    // Drop the param once it has been honoured: without this it survives on the
    // route entry, so any later render — or coming back to the tab — would pull
    // the keyboard up again. Clearing re-runs this effect with no param, which
    // returns early, and arriving again from the Add sheet still focuses.
    router.setParams({ focus: undefined });
  }, [focus]);

  // Plain handlers — the React Compiler memoizes them; manual useCallback here
  // trips the preserve-manual-memoization rule (setters aren't listed as deps).
  const onSaveAll = () => {
    // Read at the tap: a quick second tap still holds the last render's rows, saved by now.
    const toSave = readyItems.filter((i) => findFoodItem(i.id)?.item.status === 'ready');
    if (toSave.length === 0) return;
    // One over the server's per-entry bound would be refused; nothing is saved until its weight is lowered.
    const refused = toSave.map((i) => scanEntryLimitMessage(i.id)).find(Boolean);
    if (refused) {
      showToast({ message: t(refused), tone: 'error' });
      return;
    }
    const session = toSave.find((i) => i.scanSessionId)?.scanSessionId ?? '';
    toSave.forEach((i) => saveScannedItem(i.id));
    haptics.success();
    setFeedbackSession(session || null); // only prompt when there's a session to rate
  };

  // One push per visit, whichever add, calendar or Nutrition control is tapped: a quick
  // second tap would open the screen twice. Coming back to the Food tab arms it again.
  const { pushOnce } = usePushOnce();
  const openAdd = (mealSlot?: MealSlot) =>
    pushOnce(mealSlot ? { pathname: '/food/add', params: { slot: mealSlot } } : '/food/add');
  const openCalendar = () => pushOnce('/food/calendar');

  const discardReady = () => readyItems.forEach((i) => discardScannedItem(i.id));
  const discardFailed = () => failedIds.forEach((id) => discardScannedItem(id));
  const failedLogManually = () => {
    failedIds.forEach((id) => discardScannedItem(id));
    openAdd();
  };
  const rateScan = (rating: ScanFeedbackRating) => {
    if (feedbackSession) submitScanFeedback(feedbackSession, rating);
    setFeedbackSession(null);
  };

  // Feed a single SectionList so the search field never unmounts (no focus loss)
  // and the header scrolls with the content. While searching → a results
  // section; otherwise the meal sections (empty/loading/error fall to
  // ListEmptyComponent so there are no sections to render).
  const listSections = useMemo<ListSection[]>(() => {
    if (searching) {
      return results.length > 0 ? [{ kind: 'result', data: results }] : [];
    }
    // A read again over meals already held keeps them on screen.
    if (itemCount === 0) return [];
    return sections.map((s) => ({ kind: 'meal', ...s }));
  }, [searching, results, itemCount, sections]);

  // Every Retry and pull-to-refresh reloads both reads, whichever one failed.
  const reloadBoth = useCallback(() => {
    refetch();
    refetchDays();
  }, [refetch, refetchDays]);

  const onRefresh = useCallback(() => {
    haptics.impactLight(); // pull-to-refresh trigger
    setRefreshing(true);
    reloadBoth();
    // refetch() is fire-and-forget (returns void) — keep a short visible spin.
    setTimeout(() => setRefreshing(false), 700);
  }, [reloadBoth]);

  const removeRow = (id: string) => deleteFoodItem(id);

  // A logged row and a search result open the SAME detail sheet, in different
  // modes. The subject travels through the store, never the URL — a food name
  // and its macros are personal data.
  const openRow = (row: FoodRow, slot: MealSlot) =>
    pushOnce('/food/detail', () =>
      openFoodDetail({
        mode: 'logged',
        slot,
        item: {
          id: row.id,
          name: row.name,
          quantityG: row.quantityG,
          calories: row.calories,
          protein: row.protein,
          carbs: row.carbs,
          fat: row.fat,
          ...(row.fibre != null ? { fibre: row.fibre } : {}),
          version: row.version,
        },
      }),
    );

  const pick = (food: FoodSearchHit) => {
    // An API hit's per100 keeps an unknown figure null; its own fields read 0.
    const { calories, protein, carbs, fat } = food.per100 ?? { ...food, calories: food.kcalPer100 };
    pushOnce('/food/detail', () =>
      openFoodDetail({
        mode: 'search',
        name: food.name,
        kcalPer100: calories,
        proteinPer100: protein,
        carbsPer100: carbs,
        fatPer100: fat,
        fibrePer100: food.fibre,
        slot: addSlot,
      }),
    );
  };

  // The design's one-tap add: the row's trailing + logs the result straight to
  // the chosen meal (else the meal for now) instead of routing through the detail
  // sheet. Seeded exactly as detail.tsx seeds a search result, so both paths write the same row.
  const addSlot = slotFromParam(slot);
  // Clearing the search, or logging from the detail sheet, ends it, so the
  // chosen meal does not carry into a later search.
  const dropSlot = useCallback(() => {
    if (slot) router.setParams({ slot: undefined });
  }, [slot]);
  const changeQuery = (text: string) => {
    setQuery(text);
    if (!text) dropSlot();
  };
  useEffect(() => useDetailSubject.subscribe((s, prev) => s.logs !== prev.logs && dropSlot()), [dropSlot]);
  // Both "Add custom food" links carry the search's meal, so Save logs it there too.
  const openCustomFood = () => pushOnce({ pathname: '/food/custom-food', params: { slot: addSlot } });
  const quickAdd = (food: FoodSearchHit) => {
    const { calories: kcal, protein, carbs, fat } = per100Of(food);
    // An unknown figure would log as 0 nobody measured. The detail sheet takes one.
    if (!isKnownFigure(kcal)) {
      showToast({ message: t('food.energyUnknownHint'), tone: 'warn' });
      return;
    }
    if (!isKnownFigure(protein) || !isKnownFigure(carbs) || !isKnownFigure(fat)) {
      showToast({ message: t('food.macrosUnknownHint'), tone: 'warn' });
      return;
    }
    const item = {
      name: food.name,
      quantityG: SEARCH_DEFAULT_G,
      calories: Math.round(kcal),
      // Same per-100 g basis as the energy figure, to the 1 decimal place the sheet saves.
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fat: Math.round(fat * 10) / 10,
      ...(food.fibre != null ? { fibre: Math.round(food.fibre * 10) / 10 } : {}),
    };
    // Search figures come unchecked from Open Food Facts and USDA; the server would refuse this log.
    const refused = entryLimitMessage({ ...item, quantity: item.quantityG });
    if (refused) {
      showToast({ message: t(refused), tone: 'error' });
      return;
    }
    logMeal(addSlot, item, 'manual');
    showToast({
      message: t('foodLog.addedToMeal', {
        energy: formatEnergy(Math.round(kcal), energyUnit),
        slot: mealSlotName(t, addSlot).toLowerCase(),
      }),
      tone: 'success',
    });
  };

  const dayLabel = formatWeekdayDate(fromIso(selectedDate));

  return (
    // No SafeAreaView top edge: the scroll runs under the status bar so the
    // FloatingHeader strip has something to blur (design-file treatment).
    <View style={{ flex: 1, backgroundColor: surface.backgroundAlt }}>
      <SectionList<ListRow, ListSection>
        sections={listSections}
        keyExtractor={(item, index) => ('id' in item ? item.id : `${item.name}-${index}`)}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          paddingHorizontal: space.lg,
          paddingTop: insets.top + space.md,
          paddingBottom: 158,
          flexGrow: 1,
        }}
        refreshControl={
          searching ? undefined : (
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.black} />
          )
        }
        // The eyebrow + title, the calories card and the search bar live INSIDE
        // the list so they scroll away (and under the blurred header strip)
        // instead of staying pinned. Keeping it as a
        // constant header on one always-mounted SectionList means the search field
        // never remounts (no focus loss) when results appear.
        ListHeaderComponent={
          <View style={{ paddingBottom: 14, gap: 14 }}>
            <ConsentedInsights key={session} session={session} onOpen={() => pushOnce('/insights' as Href)} />
            {/* Eyebrow + large title inside the scroll — the design's header. The
                eyebrow names the day being shown, which is no longer always today
                (architecture item 3). */}
            <View style={{ paddingHorizontal: space.xs }}>
              <Pressable
                haptic={false}
                onPress={openCalendar}
                accessibilityLabel={t('food.pickDayLabel', { date: dayLabel })}
                style={({ pressed }) => ({
                  alignSelf: 'flex-start',
                  minHeight: 40,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 7,
                  opacity: pressed ? 0.55 : opacity.full,
                })}
              >
                <Text
                  variant="label"
                  color={color.secondaryLabel}
                  style={{ flexShrink: 1, textTransform: 'uppercase', letterSpacing: 1.1 }}
                >
                  {dayLabel}
                </Text>
                <Icon name="chevron-down" size={10} color={color.secondaryLabel} weight="bold" />
              </Pressable>
              <Text
                variant="title1"
                color={color.label}
                accessibilityRole="header"
                style={{ paddingRight: 52, letterSpacing: -0.6 }}
              >
                {t('food.title')}
              </Text>
            </View>
            {/* Offline queue indicator — renders null when nothing is pending. */}
            <PendingSyncBanner />
            {/* The read failed but the device has rows (possibly queued offline
                writes). They stay on screen, labelled — the empty-list ErrorState
                below covers the case where there is nothing to show at all. */}
            {loadError && itemCount > 0 ? (
              <LoadFailedNotice message={t(isPastDay ? 'food.loadFailedPast' : 'food.loadFailed')} onRetry={reloadBoth} />
            ) : null}
            {/* The dots could not be read: say so rather than let a dotless week
                pass as "nothing logged". The strip stays usable for picking a day.
                A food-log failure already shows its own message, so this one waits. */}
            {!searching && !loadError && loggedDaysError ? (
              <LoadFailedNotice message={t('food.loggedDaysFailed')} onRetry={reloadBoth} />
            ) : null}
            {/* Day switcher — hidden while searching, which is a whole-library
                view rather than a view of one day. */}
            {!searching ? (
              <WeekStrip
                selected={selectedDate}
                today={today}
                onSelect={setSelectedDate}
                loggedDays={loggedDays}
                onOpenCalendar={openCalendar}
              />
            ) : null}
            {!searching && !loadError && itemCount > 0 ? (
              <CaloriesCard
                total={total}
                macros={macroTotals}
                energyUnit={energyUnit}
                // Nutrition shows today only, so the card opens it only for today.
                onPress={selectedDate === today ? () => pushOnce('/dashboard/nutrition') : undefined}
              />
            ) : null}
            <TextField
              placeholder={t('foodLog.searchPlaceholder')}
              value={query}
              onChangeText={changeQuery}
              autoCorrect={false}
              accessibilityLabel={t('foodLog.searchPlaceholder')}
              {...({ ref: searchRef } as object)}
            />
            {!searching && feedbackSession ? (
              <ScanFeedbackPrompt onRate={rateScan} onDismiss={() => setFeedbackSession(null)} />
            ) : null}
            {!searching && readyItems.length > 0 ? (
              <ScanReviewCard
                items={readyItems}
                onWeightChange={(id, grams) => editFoodItem(id, { quantityG: grams })}
                onDiscard={discardReady}
                onSaveAll={onSaveAll}
              />
            ) : null}
            {!searching && failedIds.length > 0 ? (
              <ScanFailedCard onLogManually={failedLogManually} onDiscard={discardFailed} />
            ) : null}
          </View>
        }
        renderSectionHeader={({ section }) =>
          section.kind === 'meal' ? (
            <MealSectionHeader
              slot={section.slot}
              subtotal={section.subtotal}
              energyUnit={energyUnit}
              onAdd={() => openAdd(section.slot)}
              onDeleteMeal={section.data.length > 0 ? () => confirmDeleteMeal(section.slot, section.data, t) : undefined}
            />
          ) : null
        }
        renderItem={({ item, index, section }) => {
          if (section.kind === 'result') {
            const food = item as FoodSearchHit;
            return (
              <SearchResultRow
                food={food}
                first={index === 0}
                last={index === section.data.length - 1}
                conflict={dietaryConflict(food.name, dietaryReqs)}
                onPick={() => pick(food)}
                onAdd={() => quickAdd(food)}
                slot={addSlot}
              />
            );
          }
          // Swipe-to-delete (Reanimated); tapping the row → edit sheet Delete is
          // the accessible non-gesture alternative.
          const row = item as FoodRow;
          return (
            <Animated.View entering={rowEntering} exiting={rowExiting}>
              <SwipeableRow
                onDelete={() => removeRow(row.id)}
                confirmTitle={t('food.removeTitle', { name: row.name })}
                confirmMessage={t('food.removeMessage')}
              >
                <FoodItemRow
                  item={row}
                  first={index === 0}
                  last={index === section.data.length - 1}
                  energyUnit={energyUnit}
                  onPress={() => openRow(row, section.slot)}
                />
              </SwipeableRow>
            </Animated.View>
          );
        }}
        renderSectionFooter={({ section }) => {
          // The design has no gap after its last block. Only a failed load leaves
          // the last meal last: otherwise a list footer link follows it.
          const blockGap = section.kind === 'meal' && loadError && section === listSections[listSections.length - 1] ? 0 : 14;
          return section.kind === 'meal' && section.data.length === 0 ? (
            <Pressable
              haptic={false}
              minTapTarget={false}
              onPress={() => openAdd(section.slot)}
              accessibilityLabel={t('foodLog.addToMeal', { slot: mealSlotName(t, section.slot) })}
              style={{
                ...groupSurface(false, true),
                paddingHorizontal: space.lg,
                minHeight: 56,
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.sm,
                marginBottom: blockGap,
              }}
            >
              <Icon name="add-circle-outline" size={20} color={color.tertiaryLabel} />
              <Text variant="footnote" color={color.tertiaryLabel}>
                {t('foodLog.addToMeal', { slot: mealSlotName(t, section.slot) })}
              </Text>
            </Pressable>
          ) : (
            <View style={{ height: blockGap }} />
          );
        }}
        ListEmptyComponent={
          // "No matches" is a claim about the food database — only make it when
          // a COMPLETED search returned zero. While the debounce + round-trip
          // run, show the skeleton; when the search itself failed (offline,
          // 500), say that. Pre-audit both states rendered as a confident
          // false "No matches for 'X'" (audit 2026-08-06).
          searching && searchLoading ? (
            <View style={{ paddingTop: space.lg }}>
              <SkeletonList rows={3} />
            </View>
          ) : searching && searchError ? (
            <ErrorState
              message={t(searchErrorKey(searchError))}
              onRetry={retrySearch}
            />
          ) : searching ? (
            <EmptyState
              icon="magnifyingglass"
              title={t('foodLog.noMatches', { query: query.trim() })}
              message={t('foodLog.noMatchesHint')}
              actionLabel={t('foodLog.addCustomFood')}
              onAction={openCustomFood}
            />
          ) : loadError ? (
            <ErrorState
              message={t(isPastDay ? 'food.empty.loadFailedPast' : 'food.empty.loadFailed')}
              onRetry={reloadBoth}
              retryLabel={t('common.tryAgain')}
            />
          ) : loading && itemCount === 0 ? (
            <View style={{ paddingTop: space.lg }}>
              <SkeletonList rows={5} />
            </View>
          ) : readyItems.length > 0 || failedIds.length > 0 ? (
            // A scan card in the header IS the content — don't also say "no meals".
            null
          ) : (
            <View style={{ paddingTop: space['4xl'] }}>
              <EmptyState
                icon="fork.knife"
                title={t('foodLog.noMealsTitle')}
                message={t(isPastDay ? 'foodLog.noMealsPastMessage' : 'foodLog.noMealsMessage')}
                actionLabel={t('foodLog.addMeal')}
                onAction={() => openAdd()}
              />
            </View>
          )
        }
        ListFooterComponent={
          searching && results.length > 0 ? (
            <Pressable
              haptic={false}
              minTapTarget={false}
              onPress={openCustomFood}
              accessibilityLabel={t('foodLog.addCustomFood')}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, padding: space.md }}
            >
              <Icon name="create-outline" size={18} color={color.label} />
              <Text variant="bodyBold" color={color.label}>
                {t('foodLog.addCustomFood')}
              </Text>
            </Pressable>
          ) : !searching && !loadError && itemCount > 0 ? (
            <Pressable
              haptic={false}
              minTapTarget={false}
              onPress={() => pushOnce('/food/history')}
              accessibilityLabel={t('foodLog.mealHistory')}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs, padding: space.md }}
            >
              <Icon name="time-outline" size={16} color={color.label} />
              <Text variant="bodyBold" color={color.label}>
                {t('foodLog.mealHistory')}
              </Text>
            </Pressable>
          ) : null
        }
      />


      {/* Blurred strip the content scrolls under — decorative, no touches. */}
      <FloatingHeader />

      {/* The way into Profile, as on Summary (V2). */}
      <ProfileAvatarButton />
    </View>
  );
}

// ---------------------------------------------------------------------------

/** 5.1.2(i): the insights read waits for AI consent, as the Insights screen does. Without
 *  it the slot stays empty; consent is asked where an AI feature starts (Insights, scans,
 *  Ask Lume). Asked again each time consent changes, and afresh in each session. */
function ConsentedInsights({ session, onOpen }: { session: number; onOpen: () => void }) {
  const [aiConsent, setAiConsent] = useState(false);
  const change = useSyncExternalStore(subscribeAiConsent, aiConsentChanges);
  const [askedAt, setAskedAt] = useState(change);
  if (askedAt !== change) {
    setAskedAt(change);
    setAiConsent(false);
  }
  useEffect(() => {
    let active = true;
    void hasAiConsent().then((ok) => {
      if (active && ok && queueSession() === session) setAiConsent(true);
    });
    return () => {
      active = false;
    };
  }, [change, session]);
  return <>{aiConsent ? <InsightsBanner onOpen={onOpen} /> : null}</>;
}

// The design's calories card: an elevated white card with the day's energy as
// the hero number and the macro totals beneath it, each over a bar that fills
// against the user's own target. There is deliberately no "left today" figure
// and no calorie progress bar (UI_PASS_GAPS.md §2).
/** Amber anomaly banner: null when there are none, ErrorState when the insights
 *  read failed. Its own component so useInsights mounts, and reads, only after
 *  AI consent. */
function InsightsBanner({ onOpen }: { onOpen: () => void }) {
  const { anomalies, isError, dismiss, refetch } = useInsights();
  return (
    <AnomalyBanner
      anomalies={anomalies}
      isError={isError}
      onRetry={refetch}
      onPress={onOpen}
      onDismiss={(id) => dismiss(id, 'anomaly')}
    />
  );
}

function CaloriesCard({
  total,
  macros,
  energyUnit,
  onPress,
}: {
  total: number;
  macros: CardMacros;
  energyUnit: ReturnType<typeof useUnitPreferences>['energy'];
  onPress?: () => void;
}) {
  const { t } = useTranslation();
  const goals = useGoals().data ?? NO_GOALS;
  const columns = [
    { name: t('nutrition.protein'), tint: categoryAccent.protein, value: macros.protein, target: goals.protein },
    { name: t('nutrition.carbs'), tint: categoryAccent.carbs, value: macros.carbs, target: goals.carbs },
    { name: t('nutrition.fat'), tint: categoryAccent.fat, value: macros.fat, target: goals.fat },
    { name: t('nutrition.fibre'), tint: categoryAccent.fibre, value: macros.fibre, target: goals.fibre },
  ];
  return (
    <Card variant="elevated" onPress={onPress} style={{ gap: space.lg }}>
      <CardHeaderRow title={t('gymLog.celebration.calories')} icon="flame.fill" tint={categoryAccent.calories} />
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
        <Text variant="statLarge" color={color.label}>
          {formatNumber(kcalToDisplay(total, energyUnit))}
        </Text>
        <Text variant="callout" color={color.secondaryLabel}>
          {t('nutrition.energyLogged', { unit: energyUnit })}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: space.md }}>
        {columns.map((c) => (
          <View key={c.name} style={{ flex: 1, minWidth: 0, gap: 6 }}>
            <ProgressBar
              value={c.value != null && c.target > 0 ? c.value / c.target : 0}
              tint={c.tint}
              track={color.light2}
              height={6}
            />
            <Text variant="caption" color={color.secondaryLabel}>
              {c.name}
            </Text>
            <Text variant="statSmall" color={color.label}>
              {figureText(c.value, (g) => `${Math.round(g)}g`)}
            </Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

// ---------------------------------------------------------------------------

/** Clear a whole meal at once.
 *
 *  This capability came from `food/[meal].tsx`, which architecture item 4
 *  deleted. That screen was reachable — the nutrition detail's meal rows pushed
 *  it — so its meal-wide delete had to land somewhere rather than disappear with
 *  the route. It lives on the meal header as a long press: the design gives this
 *  row exactly one control (the black +), and inventing a second one would be
 *  adding chrome the design does not have.
 *
 *  ponytail: a long press is not discoverable. The accessibilityHint announces
 *  it to VoiceOver, but a sighted user will not find it unaided. Flagged for a
 *  human — the right answer is probably swipe-to-delete on the header or an
 *  overflow, and that is a design call, not one to make at random. */
function confirmDeleteMeal(slot: MealSlot, rows: { id: string; name: string }[], t: TFunction): void {
  haptics.warning();
  Alert.alert(
    t('foodLog.deleteMealTitle', { slot: mealSlotName(t, slot) }),
    t('foodLog.deleteMealMessage', { count: rows.length }),
    [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('foodLog.deleteMealConfirm'),
        style: 'destructive',
        onPress: () => {
          haptics.impactHeavy();
          rows.forEach((r) => deleteFoodItem(r.id));
          showToast({ message: t('foodLog.mealDeleted', { slot: mealSlotName(t, slot) }), tone: 'info' });
        },
      },
    ],
  );
}

function MealSectionHeader({
  slot,
  subtotal,
  energyUnit,
  onAdd,
  onDeleteMeal,
}: {
  slot: MealSlot;
  subtotal: number;
  energyUnit: ReturnType<typeof useUnitPreferences>['energy'];
  onAdd: () => void;
  onDeleteMeal?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <View
      style={{
        // The header is the top of the meal's white card (the design keeps
        // the slot, its total and the + inside the card, not above it).
        ...groupSurface(true, false),
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        minHeight: layout.tapTarget,
        paddingHorizontal: space.lg,
        paddingTop: space.sm,
        paddingBottom: space.sm,
      }}
    >
      {/* The slot's category dot — the one tinted mark on the row. */}
      <View style={{ width: space.md, height: space.md, borderRadius: radius.full, backgroundColor: SLOT_TINT[slot] }} />
      <Pressable
        haptic={false}
        minTapTarget={false}
        onLongPress={onDeleteMeal}
        disabled={!onDeleteMeal}
        accessibilityRole="header"
        accessibilityLabel={`${mealSlotName(t, slot)}, ${spokenEnergy(subtotal, energyUnit, t)}`}
        accessibilityHint={onDeleteMeal ? t('foodLog.deleteMealHint', { slot: mealSlotName(t, slot) }) : undefined}
      >
        <Text variant="bodyMedium" color={color.label}>
          {mealSlotName(t, slot)}
        </Text>
      </Pressable>
      <View
        style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.xs, marginLeft: 'auto' }}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Text variant="statSmall" color={color.label}>
          {formatNumber(kcalToDisplay(subtotal, energyUnit))}
        </Text>
        <Text variant="caption" color={color.tertiaryLabel}>
          {energyUnit}
        </Text>
      </View>
      {/* 44pt hit area around the design's black + disc. */}
      <Pressable
        haptic={false}
        minTapTarget={false}
        onPress={onAdd}
        accessibilityRole="button"
        accessibilityLabel={t('foodLog.addToMeal', { slot: mealSlotName(t, slot) })}
        style={{
          width: layout.tapTarget,
          height: layout.tapTarget,
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: -space.md,
        }}
      >
        <View
          style={{
            width: space['2xl'],
            height: space['2xl'],
            borderRadius: radius.full,
            backgroundColor: color.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="add" size={16} color={color.onPrimary} />
        </View>
      </Pressable>
    </View>
  );
}

function FoodItemRow({
  item,
  first,
  last,
  energyUnit,
  onPress,
}: {
  item: FoodRow;
  first: boolean;
  last: boolean;
  energyUnit: ReturnType<typeof useUnitPreferences>['energy'];
  onPress: () => void;
}) {
  const { t } = useTranslation();
  // HIG §7.2: at large text the trailing calories stack under the name/macros
  // (no clipping, no truncation) instead of colliding on one line.
  const large = useLargeText();
  // Treat an unresolved pending row as 'analyzing'. A 'failed' row is inert.
  const analyzing = item.status === 'analyzing' || (item.pending && item.status !== 'failed');
  const failed = item.status === 'failed';
  return (
    <Pressable
      haptic={false}
      minTapTarget={false}
      onPress={failed || analyzing ? undefined : onPress}
      accessible
      accessibilityRole="button"
      accessibilityLabel={
        analyzing
          ? t('food.rowAnalysing')
          : failed
            ? t('food.rowAnalysisFailed', { name: item.name })
            : `${item.name}, ${item.quantityG} ${t('food.gramsUnit')}, ${t('nutrition.protein')} ${Math.round(item.protein)}, ${t('nutrition.carbs')} ${Math.round(item.carbs)}, ${t('nutrition.fat')} ${Math.round(item.fat)}, ${spokenEnergy(item.calories, energyUnit, t)}`
      }
      accessibilityHint={analyzing || failed ? undefined : t('food.rowHint')}
      style={{
        ...groupSurface(false, last),
        flexDirection: large ? 'column' : 'row',
        alignItems: large ? 'flex-start' : 'center',
        gap: large ? space.xs : space.md,
        paddingHorizontal: space.lg,
        paddingVertical: large ? space.md : 0,
        minHeight: 60,
      }}
    >
      {/* hairline separator between rows (inset under the text) */}
      {!first ? <GroupSeparator /> : null}
      {analyzing ? (
        // Analyzing state (Task 3) — the scanned row fills in once the mock/real
        // inference resolves. Same row height so the layout doesn't jump.
        <>
          <View style={{ flex: large ? undefined : 1, gap: space.xs, paddingVertical: space.sm }}>
            <Text variant="footnote" color={color.secondaryLabel}>
              {t('food.rowAnalysing')}
            </Text>
            <Skeleton width="60%" height={14} />
          </View>
          <Skeleton width={40} height={14} />
        </>
      ) : failed ? (
        // Failed state (Task 7b) — muted row + warning glyph; the row itself is
        // inert (the top-of-log ScanFailedCard carries the recovery actions).
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flex: 1, paddingVertical: space.sm }}>
          <Icon name="alert-circle-outline" size={18} color={accent.red} />
          <Text variant="body" color={color.secondaryLabel} numberOfLines={1}>
            {item.name}
          </Text>
        </View>
      ) : (
        <>
          <View style={{ flex: large ? undefined : 1, gap: space.xs, paddingVertical: large ? 0 : space.sm }}>
            <Text variant="body" color={color.label} numberOfLines={large ? 0 : 1}>
              {item.name}
            </Text>
            <Text variant="footnote" color={color.secondaryLabel} numberOfLines={large ? 0 : 1}>
              {t('food.rowMacros', {
                grams: item.quantityG,
                protein: Math.round(item.protein),
                carbs: Math.round(item.carbs),
                fat: Math.round(item.fat),
              })}
            </Text>
          </View>
          {/* Trailing energy: the design's rounded stat number with a small unit
              caption beside it. */}
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.xs }}>
            <Text variant="statSmall" color={color.label}>
              {formatNumber(kcalToDisplay(item.calories, energyUnit))}
            </Text>
            <Text variant="caption" color={color.tertiaryLabel}>
              {energyUnit}
            </Text>
          </View>
        </>
      )}
    </Pressable>
  );
}

// A single search-result row — same rounded inset-group look as the meal rows
// (card fill, hairline separators, first/last corner rounding).
function SearchResultRow({
  food,
  first,
  last,
  conflict,
  onPick,
  onAdd,
  slot,
}: {
  food: FoodSearchHit;
  first: boolean;
  last: boolean;
  conflict: DietaryRequirement | null;
  onPick: () => void;
  onAdd: () => void;
  slot: MealSlot;
}) {
  const { t } = useTranslation();
  // Subtle, non-blocking dietary warning (Task 5): the food name matches a
  // keyword that conflicts with a requirement the user selected in onboarding.
  // Only the requirements in CONFLICT_KEYWORDS can reach here, and each has a key.
  const conflictMessage = conflict ? t(`foodLog.conflict.${conflict}`) : null;
  const warnConflict = () => conflictMessage && showToast({ message: conflictMessage, tone: 'warn' });
  return (
    <Pressable
      haptic={false}
      minTapTarget={false}
      onPress={onPick}
      onLongPress={conflict ? warnConflict : undefined}
      accessibilityRole="button"
      accessibilityLabel={t('foodLog.openFood', { name: food.name })}
      accessibilityHint={conflictMessage ?? undefined}
      style={{
        ...groupSurface(first, last),
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        paddingHorizontal: space.lg,
        minHeight: 60,
      }}
    >
      {!first ? <GroupSeparator /> : null}
      <View style={{ flex: 1, gap: space.xs, paddingVertical: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          {conflict ? <Icon name="alert-circle-outline" size={16} color={accent.orange} /> : null}
          <Text variant="body" color={color.label}>
            {food.name}
          </Text>
        </View>
        <Text variant="footnote" color={color.secondaryLabel}>
          {food.brand ? `${food.brand} · ` : ''}
          {t('foodLog.per100', { value: figureText(per100Of(food).calories, formatCalories) })}
        </Text>
      </View>
      {/* The design's black + disc, same mark as the meal-card add button — a
          button of its own that logs the food, not part of the row's press. */}
      <Pressable
        onPress={onAdd}
        accessibilityRole="button"
        accessibilityLabel={t('foodLog.addToMeal', { slot: mealSlotName(t, slot) })}
        style={{ alignItems: 'center' }}
      >
        <View
          style={{
            width: space['2xl'],
            height: space['2xl'],
            borderRadius: radius.full,
            backgroundColor: color.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="add" size={16} color={color.onPrimary} />
        </View>
      </Pressable>
    </Pressable>
  );
}
