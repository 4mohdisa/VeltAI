// Food detail — the ONE sheet behind every food-detail surface (architecture
// item 4 in DECISIONS.md). It replaces four screens that all did the same job in
// slightly different clothes: the serving picker for a manual-search hit, the
// barcode product confirm, the meal-detail item editor and the universal item
// edit sheet.
//
// The subject arrives through `@/lib/food/detailSubject` — a store, never route
// params, because a food name and its macros are personal data and this repo
// keeps personal data out of query strings.
//
// Everything on screen traces to a real value: a search result carries its own
// per-100 g macros, so the search subject shows the same macro fields as the rest.
import { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { SheetContent } from '@/components/navigation/SheetContent';
import { NumberEntryBar, type NumberEntryMode } from '@/components/common/NumberEntryBar';
import { Card } from '@/components/display/Card';
import { Button } from '@/components/forms/Button';
import { EmptyState } from '@/components/display/EmptyState';
import { ErrorState } from '@/components/display/ErrorState';
import { SkeletonList } from '@/components/display/LoadingSkeleton';
import { SegmentedField } from '@/components/forms/SegmentedField';
import { TextField } from '@/components/forms/TextField';
import { Icon } from '@/components/primitives/Icon';
import { Pressable } from '@/components/primitives/Pressable';
import { Text } from '@/components/primitives/Text';
import { showToast } from '@/components/display/toastStore';
import { categoryAccent, color, radius, ROUNDED_FACE_BY_WEIGHT, space, surface } from '@/lib/design/tokens';
import { formatCalories, formatNumber } from '@/lib/formatting';
import { haptics } from '@/lib/haptics';
import {
  deleteFoodItem,
  editFoodItem,
  editSavedFood,
  logMeal,
  lookupBarcodeResult,
  saveFood,
  slotForNow,
  unsaveFood,
  type BarcodeLookup,
} from '@/lib/data';
import { useFoodStore } from '@/lib/data/foodStore';
import { SLOTS } from '@/lib/data/mappers';
import type { FoodPer100 } from '@/lib/food/barcode';
import {
  basisOf,
  figureText,
  isKnownFigure,
  presetsFor,
  productBasis,
  useDetailSubject,
  type DetailItem,
} from '@/lib/food/detailSubject';
import { MACRO_PRECISION, rescaleServing, roundFigure } from '@/lib/food/detailRescale';
import { entryLimitMessage } from '@/lib/food/entryLimits';
import { ingredientFrom } from '@/lib/food/recipeIngredient';
import type { MealSlot } from '@/lib/mock/data';
import { mealSlotName } from '@/lib/mealSlotName';
import { closeOrFallback } from '@/lib/nav';
import { queueSession } from '@/lib/offline/queue';
import { useMounted } from '@/lib/useMounted';

// The search catalog carries no per-food serving suggestions, so a manual hit
// gets the standard four.
const SEARCH_SERVINGS = [50, 100, 150, 200];

/** The design's six pads, with its own captions and keyboards: grams and energy
 *  are whole numbers, the macros take a decimal point. Every one caps at six
 *  digits, which is NumberEntryBar's default, so none passes `maxLength`. */
type PadKey = 'grams' | 'calories' | 'protein' | 'carbs' | 'fat' | 'fibre';
const PADS: Record<PadKey, { labelKey: string; mode: NumberEntryMode }> = {
  grams: { labelKey: 'food.padGrams', mode: 'numeric' },
  calories: { labelKey: 'food.padCalories', mode: 'numeric' },
  protein: { labelKey: 'food.padProtein', mode: 'decimal' },
  carbs: { labelKey: 'food.padCarbs', mode: 'decimal' },
  fat: { labelKey: 'food.padFat', mode: 'decimal' },
  fibre: { labelKey: 'food.padFibre', mode: 'decimal' },
};

/** The design's grams chip: a 34pt pill with a 15/20 rounded figure and a 13pt
 *  pencil. No type or spacing token covers either figure. */
const CHIP_HEIGHT = 34;
const CHIP_GLYPH = 13;

/** What the sheet's fields hold. NO version, and NO id: `logMeal` assigns the row's own, and a
 *  subject id spread into the write would overwrite it. */
type FoodValues = Omit<DetailItem, 'id' | 'version'>;

export default function FoodDetailScreen() {
  const { t } = useTranslation();
  // Read the subject ONCE. The sheet is about the thing it was opened on, so a
  // later store write (the next open, or a clear on the way out) must not swap
  // the content out from under a half-finished edit.
  const [subject] = useState(() => useDetailSubject.getState().subject);
  const clearDetail = useDetailSubject((s) => s.clearDetail);
  const finishDetail = useDetailSubject((s) => s.finishDetail);

  // The scanner's own lookup rides in on the subject; the sheet looks the code
  // up itself only without one, or on Retry.
  const scanned = subject?.mode === 'barcode' ? subject.product : undefined;
  const [lookup, setLookup] = useState<BarcodeLookup | null>(scanned ? { status: 'found', product: scanned } : null);
  const [loading, setLoading] = useState(subject?.mode === 'barcode' && !scanned);
  // Bumped by Retry to run the barcode lookup again.
  const [attempt, setAttempt] = useState(0);

  // A logged row can go away behind this sheet — swipe-to-delete on the food tab,
  // a stale list, another device. Checked once, at open: editing a ghost is the
  // failure worth catching, and a LIVE check would swap the content out mid-
  // dismissal every time the sheet's own Delete ran.
  // ponytail: snapshot, not a subscription. Make it live if a real flow ever
  // deletes the row while this sheet is on screen.
  const [stillLogged] = useState(
    () =>
      subject?.mode !== 'logged' ||
      useFoodStore.getState().meals.some((m) => m.items.some((it) => it.id === subject.item.id)),
  );

  useEffect(() => {
    if (subject?.mode !== 'barcode' || (subject.product && attempt === 0)) return;
    let active = true;
    void lookupBarcodeResult(subject.code).then((result) => {
      if (!active) return;
      setLookup(result);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [subject, attempt]);

  const retryLookup = () => {
    setLoading(true);
    setAttempt((n) => n + 1);
  };

  // The sheet stays open after "Save to my dishes", so it saves its food once.
  const savedToDishes = useRef(false);
  // "Save changes" leaves the sheet, which stays mounted until navigation finishes.
  const dishChangesSaved = useRef(false);
  // A dish save can land after the sheet was closed, which already went back once.
  const mounted = useMounted();

  const close = () => {
    clearDetail();
    closeOrFallback('/(tabs)/food');
  };

  // Logged and gone: the sheet is finished with, so drop the subject on the way
  // out and land back on the food tab.
  const logAndLeave = (name: string) => {
    finishDetail();
    showToast({ message: t('food.savedAdded', { name }), tone: 'success' });
    router.replace('/(tabs)/food');
  };

  if (!subject) {
    return (
      <SheetContent variant="leading" title={t('food.title')} onClose={close}>
        <EmptyState
          icon="fork.knife"
          title={t('food.nothingToShow')}
          message={t('food.nothingToShowMessage')}
          actionLabel={t('common.done')}
          onAction={close}
        />
      </SheetContent>
    );
  }

  if (loading) {
    return (
      <SheetContent variant="leading" title={t('food.lookingUpBarcode')} onClose={close}>
        <SkeletonList rows={3} />
      </SheetContent>
    );
  }

  // The row was already gone when the sheet opened.
  if (!stillLogged) {
    return (
      <SheetContent variant="leading" title={t('food.title')} onClose={close}>
        <EmptyState
          icon="fork.knife"
          title={t('food.noLongerInLog')}
          message={t('food.noLongerInLogMessage')}
          actionLabel={t('common.done')}
          onAction={close}
        />
      </SheetContent>
    );
  }

  if (subject.mode === 'search') {
    return (
      <DetailForm
        key={`search:${subject.name}`}
        title={subject.name}
        meal={subject.slot ?? slotForNow()}
        seed={{
          name: subject.name,
          quantityG: 100,
          calories: Math.round(subject.kcalPer100 ?? 0),
          protein: subject.proteinPer100 ?? 0,
          carbs: subject.carbsPer100 ?? 0,
          fat: subject.fatPer100 ?? 0,
          // Only when the source actually had one (OFF omits it for most products).
          ...(subject.fibrePer100 != null ? { fibre: subject.fibrePer100 } : {}),
        }}
        subLine={t('foodLog.per100', { value: figureText(subject.kcalPer100, formatCalories) })}
        servings={SEARCH_SERVINGS}
        // A catalog result may carry macros; one that doesn't shows as unknown
        // (the local dev catalog carries calories only).
        per100={{
          calories: subject.kcalPer100,
          protein: subject.proteinPer100 ?? null,
          carbs: subject.carbsPer100 ?? null,
          fat: subject.fatPer100 ?? null,
          ...(subject.fibrePer100 != null ? { fibre: subject.fibrePer100 } : {}),
        }}
        macros
        onClose={close}
        onDone={(draft, slot) => {
          // 'search' isn't an EntryMethod — 'manual' matches the saved-foods path.
          logMeal(slot ?? slotForNow(), draft, 'manual');
          logAndLeave(draft.name);
        }}
      />
    );
  }

  if (subject.mode === 'barcode') {
    // Failed: the database could not be reached (offline, timeout, 5xx). That is
    // a network problem, not a miss, so it offers Retry instead of "not found".
    if (lookup?.status === 'failed') {
      return (
        <SheetContent variant="leading" onClose={close}>
          <ErrorState
            title={t('barcodeScan.lookupFailedTitle')}
            message={`${t('barcodeScan.lookupFailedReason')} ${t('barcodeScan.lookupFailedHint')}`}
            onRetry={retryLookup}
          />
        </SheetContent>
      );
    }
    // Not found: the database answered and has no such product. A real way out
    // beats an infinite loader (AUDIT_REPORT.md M1).
    if (lookup?.status !== 'found') {
      return (
        <SheetContent variant="leading" title={t('food.productNotFound')} onClose={close}>
          <View style={{ gap: space.lg, alignItems: 'center', paddingVertical: space.lg }}>
            <Icon name="barcode-outline" size={40} color={color.tertiaryLabel} />
            <Text variant="body" color={color.label} style={{ textAlign: 'center' }}>
              {t('food.productNotFoundMessage')}
            </Text>
            <Button
              title={t('food.scanAgain')}
              variant="secondary"
              onPress={() =>
                subject.slot ? router.replace(`/food/barcode-scan?slot=${subject.slot}`) : router.replace('/food/barcode-scan')
              }
            />
          </View>
        </SheetContent>
      );
    }
    const p = lookup.product;
    const first = p.servingOptions[0] ?? 100;
    const serving = ingredientFrom(
      { name: p.name, kcalPer100: p.kcalPer100, protein: p.proteinPer100, carbs: p.carbsPer100, fat: p.fatPer100, fibre: p.fibrePer100 },
      first,
    );
    const productPer100 = productBasis(p);
    return (
      <DetailForm
        key={`barcode:${subject.code}`}
        title={t('food.confirmProduct')}
        meal={subject.slot ?? slotForNow()}
        seed={{
          name: p.name,
          quantityG: first,
          calories: serving.calories,
          protein: serving.protein,
          carbs: serving.carbs,
          fat: serving.fat,
          ...(p.fibrePer100 != null ? { fibre: serving.fibre } : {}),
        }}
        subLine={`${p.brand ? `${p.brand} · ` : ''}${t('foodLog.per100', { value: figureText(productPer100.calories, formatCalories) })}`}
        servings={p.servingOptions}
        per100={{
          ...productPer100,
          ...(p.fibrePer100 != null ? { fibre: p.fibrePer100 } : {}),
        }}
        macros
        onClose={close}
        onDone={(draft, slot) => {
          logMeal(slot ?? slotForNow(), draft, 'barcode');
          logAndLeave(draft.name);
        }}
      />
    );
  }

  if (subject.mode === 'saved') {
    // A saved dish logs at the portion on screen, rescaled from its own per-gram
    // values like a logged row. "Save changes" is what rewrites the dish itself.
    const item = subject.item;
    const basis = basisOf(item);
    return (
      <DetailForm
        key={`saved:${item.id}`}
        title={t('food.editFoodTitle')}
        seed={item}
        servings={basis ? presetsFor(item.quantityG) : undefined}
        per100={basis ?? undefined}
        macros
        meal={subject.slot ?? slotForNow()}
        onClose={close}
        onDone={(draft, slot) => {
          logMeal(slot ?? slotForNow(), draft, 'manual');
          logAndLeave(draft.name);
        }}
        secondary={{
          label: t('food.saveChanges'),
          run: async (draft) => {
            if (dishChangesSaved.current) return;
            dishChangesSaved.current = true;
            const session = queueSession();
            try {
              await editSavedFood(item.id, {
                name: draft.name,
                servingG: draft.quantityG,
                calories: draft.calories,
                protein: draft.protein,
                carbs: draft.carbs,
                fat: draft.fat,
                ...(draft.fibre != null ? { fibre: draft.fibre } : {}),
              });
            } catch {
              if (queueSession() !== session) return;
              dishChangesSaved.current = false;
              showToast({ message: t('preferences.food.saveFailed'), tone: 'error' });
              return;
            }
            if (queueSession() !== session || !mounted.current) return;
            close();
          },
        }}
        remove={{
          label: t('food.savedRemoveAction'),
          confirm: t('food.unsaveTitle', { name: item.name }),
          run: () => {
            unsaveFood(item.id);
            showToast({ message: t('food.savedRemoved'), tone: 'info' });
            close();
          },
        }}
      />
    );
  }

  // 'review' edits the name only; 'logged' is the full item editor (V6): serving
  // presets scaled from the row's OWN per-gram values, read-only numbers until
  // "Edit values manually", and a meal switch that moves the row on the server.
  const item = subject.item;
  const review = subject.mode === 'review';
  const loggedSlot = subject.mode === 'logged' ? subject.slot : undefined;
  const basis = review ? null : basisOf(item);
  return (
    <DetailForm
      key={`${subject.mode}:${item.id}`}
      title={review ? t('food.renameFoodTitle') : t('food.editItemTitle')}
      ctaLabel={review ? t('food.saveName') : t('food.saveChanges')}
      seed={item}
      servings={basis ? presetsFor(item.quantityG) : undefined}
      per100={basis ?? undefined}
      macros
      nameOnly={review}
      lockValues={!review}
      meal={loggedSlot}
      onClose={close}
      onDone={(draft, meal) => {
        editFoodItem(item.id, review ? { name: draft.name } : draft, meal !== loggedSlot ? meal : undefined, item.version);
        close();
      }}
      // Star equivalent: keep this logged food for one-tap re-adding later.
      secondary={
        review
          ? undefined
          : {
              label: t('food.saveToDishes'),
              icon: 'bookmark-outline',
              run: (draft) => {
                if (savedToDishes.current) return;
                savedToDishes.current = true;
                saveFood({
                  name: draft.name,
                  servingG: draft.quantityG,
                  calories: draft.calories,
                  protein: draft.protein,
                  carbs: draft.carbs,
                  fat: draft.fat,
                  ...(draft.fibre != null ? { fibre: draft.fibre } : {}),
                });
                showToast({ message: t('food.savedToDishes'), tone: 'success' });
              },
            }
      }
      remove={
        review
          ? undefined
          : {
              label: t('food.deleteItem'),
              confirm: t('food.deleteConfirm', { name: item.name }),
              run: () => {
                deleteFoodItem(item.id);
                showToast({ message: t('food.deleteToast', { name: item.name }), tone: 'info' });
                close();
              },
            }
      }
    />
  );
}

// ---------------------------------------------------------------------------

type DetailFormProps = {
  title: string;
  seed: FoodValues;
  /** Line under the name: the brand and the energy density it came from. */
  subLine?: string;
  /** Suggested serving sizes in grams. Omitted when the subject has no catalog. */
  servings?: number[];
  /** Per-100 g basis. Picking a serving — or typing grams — re-derives the
   *  numbers from it, which is also what discards a manual override. A figure it
   *  does not know shows as a dash until one is typed, and logs as 0. */
  per100?: FoodPer100 & { fibre?: number };
  /** False when the source carries no macros at all. */
  macros: boolean;
  /** Review rename: the name is the only editable field. */
  nameOnly?: boolean;
  /** A logged row: its numbers are what was eaten, so they read as values —
   *  changed by picking a serving — until "Edit values manually" opens the fields. */
  lockValues?: boolean;
  /** The row's meal. Given → a meal switch, whose value goes to onDone. */
  meal?: MealSlot;
  onDone: (draft: FoodValues, meal?: MealSlot) => void;
  /** The primary pill's words. The design names what the pill does — "Save
   *  changes" for something already logged. Omitted for a new food, whose pill
   *  follows the meal control: "Add to lunch". */
  ctaLabel?: string;
  /** The secondary pill under the primary one, given the current values. */
  secondary?: { label: string; icon?: string; run: (draft: FoodValues) => void };
  remove?: { label: string; confirm: string; run: () => void };
  onClose: () => void;
};

// The whole sheet body. Field state is seeded from `seed` and re-seeded by the
// caller's `key` when a different subject opens.
function DetailForm({
  title,
  seed,
  subLine,
  servings,
  per100,
  macros,
  nameOnly = false,
  lockValues = false,
  meal,
  onDone,
  ctaLabel: fixedCtaLabel,
  secondary,
  remove,
  onClose,
}: DetailFormProps) {
  const { t } = useTranslation();
  const slotLabel = (s: MealSlot) => (SLOTS.includes(s) ? mealSlotName(t, s) : t('foodLog.addMeal'));
  const [manual, setManual] = useState(!lockValues);
  const [slot, setSlot] = useState(meal);
  const ctaSlot = slot ?? slotForNow();
  const ctaLabel =
    fixedCtaLabel ??
    (SLOTS.includes(ctaSlot) ? t('addMenu.addToSlot', { slot: slotLabel(ctaSlot).toLowerCase() }) : slotLabel(ctaSlot));
  const [name, setName] = useState(seed.name);
  const [grams, setGrams] = useState(String(seed.quantityG));
  // A field's text: empty while the basis does not know the figure.
  const field = (key: keyof FoodPer100, value: number) =>
    per100 && !isKnownFigure(per100[key]) ? '' : String(value);
  const [calories, setCalories] = useState(field('calories', seed.calories));
  const [protein, setProtein] = useState(field('protein', seed.protein));
  const [carbs, setCarbs] = useState(field('carbs', seed.carbs));
  const [fat, setFat] = useState(field('fat', seed.fat));
  // Undefined stays undefined: a food whose source had no fibre figure must not
  // acquire one by being opened.
  const [fibre, setFibre] = useState<number | undefined>(seed.fibre);
  // Which pad is open, and its raw entry string. One pad at a time, as in the
  // design (`hEdit` / `hEditStr` there).
  const [editing, setEditing] = useState<PadKey | null>(null);
  const [entry, setEntry] = useState('');

  // A figure the source does not have, and none typed: logging would write a 0 nobody measured.
  // Energy is named first; then protein, carbs or fat.
  const energyUnknown = calories === '';
  const macrosUnknown = protein === '' || carbs === '' || fat === '';
  const figureUnknown = energyUnknown || macrosUnknown;

  // What a field shows; an empty one is an unknown figure.
  const shown = (v: string, precision: number, format: (known: number) => string) =>
    figureText(v === '' ? null : roundFigure(v, precision), format);

  const draft = (): FoodValues => ({
    name: name.trim() || seed.name,
    quantityG: roundFigure(grams, MACRO_PRECISION),
    calories: roundFigure(calories),
    protein: roundFigure(protein, MACRO_PRECISION),
    carbs: roundFigure(carbs, MACRO_PRECISION),
    fat: roundFigure(fat, MACRO_PRECISION),
    ...(fibre != null ? { fibre: roundFigure(String(fibre), MACRO_PRECISION) } : {}),
  });

  // Changing the serving rescales from the product/catalog basis — so it also
  // throws away whatever was typed over the top of the last serving.
  const applyGrams = (next: string) => {
    setGrams(next);
    if (!per100) return;
    const scaled = rescaleServing(per100, next);
    setCalories(field('calories', scaled.calories));
    setProtein(field('protein', scaled.protein));
    setCarbs(field('carbs', scaled.carbs));
    setFat(field('fat', scaled.fat));
    if (scaled.fibre != null) setFibre(scaled.fibre);
  };

  // The pad writes straight into the field it was opened on. Grams goes through
  // applyGrams, which re-derives the rest — the design's "editing grams clears
  // every other override", and the same path a serving chip takes.
  const setPadValue: Record<PadKey, (value: number) => void> = {
    grams: (v) => applyGrams(String(Math.round(v))),
    calories: (v) => setCalories(String(v)),
    protein: (v) => setProtein(String(v)),
    carbs: (v) => setCarbs(String(v)),
    fat: (v) => setFat(String(v)),
    // The one number held as a number; display and save round it to 1 decimal place.
    fibre: (v) => setFibre(v),
  };

  // Tapping the open field closes the pad, any other field switches it, and the
  // entry string always starts empty.
  const startEdit = (key: PadKey) => () => {
    setEntry('');
    setEditing((open) => (open === key ? null : key));
  };

  // The figure greys while the pad waits for its first keystroke, to show the
  // typed number will replace it.
  const figureColor = (key: PadKey) => (editing === key && !entry ? color.tertiaryLabel : color.label);

  const kcalRow = (tint: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
      <Text variant="statLarge" color={tint} style={{ letterSpacing: -1 }}>
        {shown(calories, 1, formatNumber)}
      </Text>
      <Text variant="callout" color={color.secondaryLabel}>
        {t('dashboard.kcal')}
      </Text>
    </View>
  );

  // The pad has no ceiling; the server refuses an entry over its bound, and
  // offline it would show in the day until then. The sheet stays open to fix it.
  // Every onDone and remove leaves the sheet, which stays mounted until navigation
  // finishes, so a second tap in that time would log, edit or delete the food again.
  const done = useRef(false);
  /** The current values, or null after saying why they are too large to write. */
  const valuesWithinLimit = (): FoodValues | null => {
    const values = draft();
    const refused = entryLimitMessage({ ...values, quantity: values.quantityG });
    if (!refused) return values;
    showToast({ message: t(refused), tone: 'error' });
    return null;
  };
  const save = () => {
    const values = valuesWithinLimit();
    if (!values || figureUnknown || done.current) return;
    done.current = true;
    onDone(values, slot);
  };

  // Numbers are tap-to-edit once the sheet is in its editing mode. A review
  // (rename) sheet never is: only the name goes to `onDone` there.
  const editable = !nameOnly && manual;
  const showServings = !!servings && servings.length > 0;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <SheetContent variant="leading" title={title} onClose={onClose}>
        {subLine ? (
          <Card>
            <View style={{ gap: space.xs }}>
              <Text variant="title3" color={color.label}>
                {name}
              </Text>
              <Text variant="footnote" color={color.secondaryLabel}>
                {subLine}
              </Text>
            </View>
          </Card>
        ) : null}

        {/* Serving size: the design shares one row between the caption and the
            tappable grams chip, over the food's own presets. With no chip there is
            nothing to share the row with, so the presets carry their own label. */}
        {showServings || editable ? (
          <View style={{ gap: space.sm }}>
            {editable ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <Text
                  variant="label"
                  color={color.secondaryLabel}
                  style={{ flex: 1, letterSpacing: 1.1, textTransform: 'uppercase' }}
                >
                  {t('food.servingSize')}
                </Text>
                <Pressable
                  onPress={startEdit('grams')}
                  minTapTarget={false}
                  accessibilityLabel={t('food.tileEditLabel', { label: t('food.servingSize') })}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: space.xs,
                    minHeight: CHIP_HEIGHT,
                    paddingHorizontal: space.md,
                    borderRadius: radius.pill,
                    backgroundColor: editing === 'grams' ? surface.tilePressed : surface.tile,
                  }}
                >
                  <Text
                    color={figureColor('grams')}
                    style={{ fontSize: 15, lineHeight: 20, fontFamily: ROUNDED_FACE_BY_WEIGHT['600'] }}
                  >
                    {`${roundFigure(grams, MACRO_PRECISION)} ${t('food.gramsUnit')}`}
                  </Text>
                  {editing === 'grams' ? null : <Icon name="pencil" size={CHIP_GLYPH} color={color.tertiaryLabel} />}
                </Pressable>
              </View>
            ) : null}
            {servings && servings.length > 0 ? (
              <SegmentedField
                label={editable ? undefined : t('food.servingSize')}
                value={grams}
                onChange={applyGrams}
                options={servings.map((g) => ({ label: `${g} ${t('food.gramsUnit')}`, value: String(g) }))}
                variant="inset"
              />
            ) : null}
          </View>
        ) : null}

        {/* The design's readout: energy as the hero rounded number over the grams
            it belongs to. It mirrors the fields below — never a second source. */}
        <View style={{ alignItems: 'center', gap: space.xs }}>
          {editable ? (
            <Pressable
              onPress={startEdit('calories')}
              minTapTarget={false}
              accessibilityLabel={t('food.tileEditLabel', { label: t('gymLog.celebration.calories') })}
              style={{
                paddingHorizontal: space.sm,
                paddingVertical: space.xs,
                borderRadius: radius.sm,
                backgroundColor: editing === 'calories' ? surface.tile : 'transparent',
              }}
            >
              {kcalRow(figureColor('calories'))}
            </Pressable>
          ) : (
            kcalRow(color.label)
          )}
          <Text variant="footnote" color={color.secondaryLabel}>
            {t('food.caloriesForGrams', { grams: roundFigure(grams, MACRO_PRECISION) })}
          </Text>
          {figureUnknown ? (
            <Text variant="footnote" color={color.secondaryLabel} style={{ textAlign: 'center' }}>
              {t(energyUnknown ? 'food.energyUnknownHint' : 'food.macrosUnknownHint')}
            </Text>
          ) : null}
        </View>

        <TextField label={t('food.nameField')} value={name} onChangeText={setName} autoCapitalize="words" />

        {nameOnly ? null : !manual ? (
          <>
            {macros ? (
              <View style={{ gap: space.md }}>
                {[
                  { label: t('nutrition.protein'), value: shown(protein, MACRO_PRECISION, String), tint: categoryAccent.protein },
                  { label: t('nutrition.carbs'), value: shown(carbs, MACRO_PRECISION, String), tint: categoryAccent.carbs },
                  { label: t('nutrition.fat'), value: shown(fat, MACRO_PRECISION, String), tint: categoryAccent.fat },
                  // Fibre only when this food's source carried one — the row is
                  // absent rather than showing a 0 nobody measured.
                  ...(fibre != null ? [{ label: t('nutrition.fibre'), value: String(roundFigure(String(fibre), MACRO_PRECISION)), tint: categoryAccent.fibre }] : []),
                ].map(({ label, value, tint }) => (
                  <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                    <View style={{ width: space.sm, height: space.sm, borderRadius: radius.full, backgroundColor: tint }} />
                    <Text variant="body" color={color.label} style={{ flex: 1 }}>
                      {label}
                    </Text>
                    <Text variant="bodyMedium" color={color.label}>
                      {`${value} ${t('food.gramsUnit')}`}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
            <Pressable
              onPress={() => setManual(true)}
              accessibilityRole="button"
              accessibilityLabel={t('food.editValuesManually')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, alignSelf: 'flex-start' }}
            >
              <Icon name="pencil" size={15} color={color.secondaryLabel} />
              <Text variant="callout" color={color.secondaryLabel}>
                {t('food.editValuesManually')}
              </Text>
            </Pressable>
          </>
        ) : macros ? (
          /* The design's macro grid: two columns of tappable tiles, each a dot, its
             name and the value in grams. Tapping one opens its pad; grams and energy
             are edited on the chip and the readout above. */
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.sm }}>
            {[
              { key: 'protein' as const, label: t('nutrition.protein'), value: shown(protein, MACRO_PRECISION, String), tint: categoryAccent.protein },
              { key: 'carbs' as const, label: t('nutrition.carbs'), value: shown(carbs, MACRO_PRECISION, String), tint: categoryAccent.carbs },
              { key: 'fat' as const, label: t('nutrition.fat'), value: shown(fat, MACRO_PRECISION, String), tint: categoryAccent.fat },
              // Fibre only when this food's source carried one — the tile is
              // absent rather than showing a 0 nobody measured.
              ...(fibre != null
                ? [{ key: 'fibre' as const, label: t('nutrition.fibre'), value: String(roundFigure(String(fibre), MACRO_PRECISION)), tint: categoryAccent.fibre }]
                : []),
            ].map(({ key, label, value, tint }) => (
              <Pressable
                key={key}
                onPress={startEdit(key)}
                minTapTarget={false}
                accessibilityLabel={t('food.tileEditLabel', { label })}
                // Two columns, leaving the design's gap between them.
                style={{
                  width: '48%',
                  gap: space.xs,
                  padding: space.md,
                  borderRadius: radius.md,
                  backgroundColor: editing === key ? surface.tile : 'transparent',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  <View style={{ width: space.sm, height: space.sm, borderRadius: radius.full, backgroundColor: tint }} />
                  <Text variant="caption" color={color.secondaryLabel}>
                    {label}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.xs }}>
                  <Text variant="statSmall" color={figureColor(key)}>
                    {value}
                  </Text>
                  <Text variant="caption" color={color.tertiaryLabel}>
                    {t('food.gramsUnit')}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        ) : null}

        {/* The design's primary action: a full-width black pill after the fields,
            above the secondary "save" and the destructive remove. */}
        {slot ? (
          <View style={{ gap: space.sm }}>
            <Text variant="label" color={color.secondaryLabel} style={{ letterSpacing: 1.1, textTransform: 'uppercase' }}>
              {t('food.quickAddMeal')}
            </Text>
            <SegmentedField
              value={slot}
              onChange={(v) => setSlot(v)}
              options={SLOTS.map((s) => ({ label: slotLabel(s), value: s }))}
              variant="inset"
              compact
            />
          </View>
        ) : null}

        <Button title={ctaLabel} onPress={save} disabled={figureUnknown} />

        {secondary ? (
          <Button
            title={secondary.label}
            variant="secondary"
            icon={secondary.icon}
            onPress={() => {
              const values = valuesWithinLimit();
              if (values) secondary.run(values);
            }}
          />
        ) : null}

        {remove ? (
          <Button
            title={remove.label}
            variant="destructive"
            icon="trash"
            // Confirm before deleting — the global destructive rule, same pattern
            // as SwipeableRow.
            onPress={() => {
              haptics.warning();
              Alert.alert(remove.confirm, undefined, [
                { text: t('common.cancel'), style: 'cancel' },
                {
                  text: t('common.delete'),
                  style: 'destructive',
                  onPress: () => {
                    if (done.current) return;
                    done.current = true;
                    haptics.impactHeavy();
                    remove.run();
                  },
                },
              ]);
            }}
          />
        ) : null}
      </SheetContent>

      {editing ? (
        <NumberEntryBar
          label={t(PADS[editing].labelKey)}
          value={entry}
          mode={PADS[editing].mode}
          onChange={(text, value) => {
            setEntry(text);
            setPadValue[editing](value);
          }}
          onDone={() => setEditing(null)}
        />
      ) : null}
    </KeyboardAvoidingView>
  );
}
