// Quick Add — a native formSheet: just calories (+ meal slot), no macro
// breakdown. Posts to /api/food/logs, then reflects the row in the local
// food log so it shows immediately.
//
// V1 design pass: the design's Quick add is a hero kcal figure flanked by ±50
// discs, four +kcal preset pills, the meal chips and a black confirm pill.
// Tapping the figure opens NumberEntryBar over the keyboard and hides the
// discs, presets and pill until Done — the design's one number-entry model, so
// there is no boxed field and no stepper here.
//
// Offline (audit 2026-08-06): a transient failure QUEUES the write — pre-audit
// it was swallowed, the row lived only in this session's store, and the success
// toast lied: the entry vanished at next launch. An expired session (401) queues
// it too. A permanent 4xx keeps the sheet open with an error instead of
// pretending. The first POST and every replay
// carry one idempotency key, so a POST that timed out after the server saved it
// is not saved again. /api/food/quick-add ignores that key, so it is not used.
import { useRef, useState, useSyncExternalStore } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { SheetContent } from '@/components/navigation/SheetContent';
import { NumberEntryBar } from '@/components/common/NumberEntryBar';
import { Button, SegmentedField } from '@/components/forms';
import { Icon } from '@/components/primitives/Icon';
import { Pressable } from '@/components/primitives/Pressable';
import { Text } from '@/components/primitives/Text';
import { showToast, type ToastInput } from '@/components/display/toastStore';
import { color, layout, opacity, radius, space, surface } from '@/lib/design/tokens';
import { formatCalories, formatNumber } from '@/lib/formatting';
import { sessionExpiredToast } from '@/lib/auth/sessionExpiredToast';
import { saveFoodLog, slotFromParam } from '@/lib/data';
import { selectedFoodDate, useFoodStore } from '@/lib/data/foodStore';
import { SLOTS } from '@/lib/data/mappers';
import type { MealSlot } from '@/lib/mock/data';
import { mealSlotName } from '@/lib/mealSlotName';
import { entryLimitMessage } from '@/lib/food/entryLimits';
import { closeOrFallback } from '@/lib/nav';
import { queueSession, subscribe } from '@/lib/offline/queue';

/** The design's figure: 250 kcal to start, ±50 on the discs, four add-on presets. */
const DEFAULT_KCAL = 250;
const STEP = 50;
const PRESETS = [100, 250, 500, 750];
/** The design's glyph size inside the discs — no token covers it. */
const DISC_GLYPH = 20;
/** The design's pressed dim on the hero figure — no token covers it. */
const HERO_PRESSED_OPACITY = 0.6;

export default function QuickAddScreen() {
  // What one account typed belongs to that account: a sign out or a switch of account starts the sheet afresh.
  const session = useSyncExternalStore(subscribe, queueSession);
  return <QuickAdd key={session} />;
}

function QuickAdd() {
  const { t } = useTranslation();
  // Slot targeting from the food log's per-meal "+" (via the add menu).
  const { slot } = useLocalSearchParams<{ slot?: string }>();
  const [kcal, setKcal] = useState(DEFAULT_KCAL);
  // Raw entry string while the bar is open; empty greys the figure out, as the
  // design does, to show the typed number will replace it.
  const [entry, setEntry] = useState('');
  const [editing, setEditing] = useState(false);
  const [mealType, setMealType] = useState<MealSlot>(() => slotFromParam(slot));
  const [submitting, setSubmitting] = useState(false);
  // Set in the same tap, so a second tap before the next render does not log again.
  const sending = useRef(false);

  const add = async () => {
    // The −50 disc and a cleared figure both reach 0, which would log an empty row.
    if (sending.current || kcal <= 0) return;
    const name = 'Quick add';
    const item = { name, quantityG: 0, calories: kcal, protein: 0, carbs: 0, fat: 0 };
    // The presets and + have no ceiling; the server would refuse it, or offline it would show until then.
    const refused = entryLimitMessage(item);
    if (refused) {
      showToast({ message: t(refused), tone: 'error' });
      return;
    }
    sending.current = true;
    setSubmitting(true);
    // A reply that comes after a sign out or a switch of account belongs to no one on screen,
    // so it shows no toast and does not go back.
    const session = queueSession();
    const release = () => {
      sending.current = false;
      setSubmitting(false);
    };
    const savedMessage = t('foodLog.addedToMeal', {
      energy: formatCalories(kcal),
      slot: mealSlotName(t, mealType).toLowerCase(),
    });
    let queuedToast: ToastInput = {
      message: t('food.quickAddOffline', { calories: formatCalories(kcal) }),
      tone: 'success',
    };
    // Opened by a link, no tab is under this sheet to move the day on at midnight.
    useFoodStore.getState().followToday();
    let row: { id: string } | null;
    try {
      row = await saveFoodLog(
        mealType,
        item,
        {
          date: selectedFoodDate(),
          meal_type: mealType,
          food_name: name,
          calories: kcal,
          source: 'quick_add',
        },
        {
          onExpired: () => {
            queuedToast = sessionExpiredToast();
          },
        },
      );
    } catch {
      if (queueSession() !== session) return release();
      showToast({ message: t('food.quickAddFailed'), tone: 'error' });
      return release();
    }
    if (queueSession() !== session) return release();
    // No row: the write is queued and replays when the connection or session is back.
    showToast(row ? { message: savedMessage, tone: 'success' } : queuedToast);
    // Clear the busy state when we can't navigate away (deep-linked as the entry
    // route), otherwise the button spins forever (AUDIT_REPORT.md M4).
    if (router.canGoBack()) router.back();
    else release();
  };

  const disc = (name: 'remove' | 'add', a11y: string, onPress: () => void) => (
    <Pressable
      onPress={onPress}
      accessibilityLabel={a11y}
      style={({ pressed }) => ({
        width: layout.buttonHeight,
        height: layout.buttonHeight,
        borderRadius: radius.full,
        backgroundColor: pressed ? surface.tilePressed : surface.tile,
        opacity: opacity.full,
        alignItems: 'center',
        justifyContent: 'center',
      })}
    >
      <Icon name={name} size={DISC_GLYPH} color={color.label} />
    </Pressable>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <SheetContent variant="leading" title={t('addMenu.quickAdd')} onClose={() => closeOrFallback('/(tabs)/food')}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xl }}>
          {editing ? null : disc('remove', t('food.quickAddDecrease', { step: STEP }), () => setKcal((n) => Math.max(0, n - STEP)))}
          <Pressable
            onPress={() => {
              setEntry('');
              setEditing((open) => !open);
            }}
            minTapTarget={false}
            accessibilityLabel={t('food.tileEditLabel', { label: t('gymLog.celebration.calories') })}
            style={({ pressed }) => ({
              flex: 1,
              alignItems: 'center',
              borderRadius: radius.md,
              opacity: pressed ? HERO_PRESSED_OPACITY : opacity.full,
            })}
          >
            {/* The design's hero figure: tight tracking, greyed while it waits
                for the first keystroke. */}
            <Text variant="statHero" color={editing && !entry ? color.tertiaryLabel : color.label} style={{ letterSpacing: -1.4 }}>
              {formatNumber(kcal)}
            </Text>
            <Text variant="footnote" color={color.secondaryLabel}>
              {editing ? t('dashboard.kcal') : t('food.quickAddKcalHint')}
            </Text>
          </Pressable>
          {editing ? null : disc('add', t('food.quickAddIncrease', { step: STEP }), () => setKcal((n) => n + STEP))}
        </View>

        {editing ? null : (
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            {PRESETS.map((preset) => (
              <Pressable
                key={preset}
                onPress={() => setKcal((n) => n + preset)}
                minTapTarget={false}
                style={({ pressed }) => ({
                  flex: 1,
                  minHeight: layout.tapTarget,
                  borderRadius: radius.pill,
                  backgroundColor: pressed ? surface.tilePressed : surface.tile,
                  opacity: opacity.full,
                  alignItems: 'center',
                  justifyContent: 'center',
                })}
              >
                {/* 15/20 semibold — the design's preset pill, no token covers it. */}
                <Text color={color.label} style={{ fontSize: 15, lineHeight: 20, fontWeight: '600' }}>
                  {`+${preset}`}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        <View style={{ gap: space.sm }}>
          <Text variant="label" color={color.secondaryLabel} style={{ letterSpacing: 1.1, textTransform: 'uppercase' }}>
            {t('food.quickAddMeal')}
          </Text>
          <SegmentedField<MealSlot>
            value={mealType}
            onChange={setMealType}
            options={SLOTS.map((s) => ({ label: mealSlotName(t, s), value: s }))}
            variant="inset"
            compact
          />
        </View>

        {editing ? null : (
          // Less padding lets the Button's 52pt minHeight set the pill's height, as in the design.
          <Button
            title={t('food.quickAddAction', { calories: formatCalories(kcal) })}
            onPress={() => void add()}
            disabled={kcal <= 0}
            loading={submitting}
            style={{ paddingVertical: space.md }}
          />
        )}
      </SheetContent>

      {editing ? (
        <NumberEntryBar
          label={t('food.padCalories')}
          value={entry}
          mode="numeric"
          maxLength={5}
          onChange={(text, value) => {
            setEntry(text);
            setKcal(Math.round(value));
          }}
          onDone={() => setEditing(false)}
        />
      ) : null}
    </KeyboardAvoidingView>
  );
}
