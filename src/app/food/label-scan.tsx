// C3 · Nutrition-label scan — full-screen capture → OCR read → editable review.
// Capture a nutrition-facts panel, POST it to /api/scan/label (per-100g OCR),
// present it PER SERVING for edit, then save to the food log. Fully graceful:
// no camera, no API key, or offline → an empty review the user hand-fills.
// Never crashes.
import { useRef, useState, useSyncExternalStore } from 'react';
import { Linking, ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useTranslation } from 'react-i18next';
import { track } from '@/lib/analytics';
import { hasAiConsent } from '@/lib/ai/consent';
import { closeOrFallback, navigate } from '@/lib/nav';

import { Icon } from '@/components/primitives/Icon';
import { Pressable } from '@/components/primitives/Pressable';
import { Text } from '@/components/primitives/Text';
import { Button } from '@/components/forms/Button';
import { TextField } from '@/components/forms/TextField';
import { SegmentedField } from '@/components/forms/SegmentedField';
import { Stepper } from '@/components/forms/Stepper';
import { Badge } from '@/components/display/Badge';
import { Screen } from '@/components/navigation/Screen';
import { CaptureGuidanceOverlay } from '@/components/food/CaptureGuidanceOverlay';
import { showToast, type ToastInput } from '@/components/display/toastStore';
import { color, radius, space, surface } from '@/lib/design/tokens';
import { formatNumber } from '@/lib/formatting';
import { STORAGE_KEYS } from '@/lib/storage/secureStore';
import { sessionExpiredToast } from '@/lib/auth/sessionExpiredToast';
import { saveFoodLog, slotFromParam } from '@/lib/data';
import { api, ApiError, type ScanLabelResult } from '@/lib/api';
import { selectedFoodDate, useFoodStore } from '@/lib/data/foodStore';
import { handleUpgradeRequired, isUpgradeRequired } from '@/lib/billing/upgradePrompt';
import { mealSlotName } from '@/lib/mealSlotName';
import { formatDecimal, servingToCanonical } from '@/lib/units';
import { entryLimitMessage } from '@/lib/food/entryLimits';
import { typedFigure, typedNumber } from '@/lib/food/customFoodValues';
import { figureText, isKnownFigure } from '@/lib/food/detailSubject';
import { queueSession, subscribe } from '@/lib/offline/queue';
import { useStillHere } from '@/lib/useMounted';
import type { MealSlot } from '@/lib/mock/data';

type Phase = 'capture' | 'reading' | 'review';
type Band = 'High' | 'Medium' | 'Low';

const SLOTS: MealSlot[] = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

const round1 = (n: number): number => Math.round(n * 10) / 10;
// A typed figure times the servings, as the total shows it: a dash while blank or unreadable, never 0.
const totalText = (s: string, servings: number): string => figureText(typedNumber(s), (n) => formatNumber(n * servings));
// Same cap as NumberEntryBar's default.
const AMOUNT_MAX_LENGTH = 6;
// Task thresholds: >=80 High, >=50 Medium, else Low.
const bandFor = (confidence: number): Band => (confidence >= 80 ? 'High' : confidence >= 50 ? 'Medium' : 'Low');
const BAND_KEY: Record<Band, string> = {
  High: 'labelScan.confidenceHigh',
  Medium: 'labelScan.confidenceMedium',
  Low: 'labelScan.confidenceLow',
};

// What is read or typed belongs to the session it was entered in: a new account, or a
// sign-out, starts the screen afresh, so nothing typed can be saved to the next account.
export default function LabelScanScreen() {
  const session = useSyncExternalStore(subscribe, queueSession);
  return <LabelScan key={session} />;
}

function LabelScan() {
  const { t } = useTranslation();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [phase, setPhase] = useState<Phase>('capture');

  // Per-serving editable fields (strings so the inputs stay controlled).
  const [foodName, setFoodName] = useState('');
  const [servingSize, setServingSize] = useState('100');
  const [servingUnit, setServingUnit] = useState('g');
  // Blank until read or typed: an unread figure is unknown, not 0.
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [fibre, setFibre] = useState('');
  const [servings, setServings] = useState(1);
  const [band, setBand] = useState<Band>('Low');
  // A meal's "Add to dinner" passes ?slot; with none, the meal for the time of day.
  const { slot } = useLocalSearchParams<{ slot?: string }>();
  const [mealType, setMealType] = useState<MealSlot>(() => slotFromParam(slot));
  const [submitting, setSubmitting] = useState(false);
  // Set in the same tap, so a second tap before the next render does not log again.
  const sending = useRef(false);

  // Convert the API's per-100g values back to PER SERVING (serving_size_g<=0 → 100).
  const prefillFrom = (r: ScanLabelResult) => {
    const size = r.serving_size_g > 0 ? r.serving_size_g : 100;
    // A figure the reply left out prefills its field blank, as unread, never as "NaN" or 0.
    const per = (v: number | null | undefined, round = round1) => (isKnownFigure(v) ? String(round((v * size) / 100)) : '');
    setFoodName(r.food_name);
    setServingSize(String(round1(size)));
    setServingUnit('g');
    setCalories(per(r.calories_per_100g, Math.round));
    setProtein(per(r.protein_per_100g));
    setCarbs(per(r.carbs_per_100g));
    setFat(per(r.fat_per_100g));
    setFibre(per(r.fibre_per_100g));
    setBand(bandFor(r.confidence));
  };

  // Set in the same tap, as `sending` is for Save, so a second tap before the reading
  // screen shows does not take a second photo or send a second scan.
  const capturing = useRef(false);
  const startedHere = useStillHere();

  const capture = async () => {
    if (capturing.current) return;
    capturing.current = true;
    // Closed, or signed out, while consent was checked or the label read: the answer shows and opens nothing.
    const stillHere = startedHere();
    try {
      // 5.1.2(i): label photos go to Google Gemini — the consent screen comes
      // before the first capture; nothing is taken or sent without it.
      const isGiven = await hasAiConsent();
      if (!stillHere()) return;
      if (!isGiven) {
        navigate('/ai-consent');
        return;
      }
      setPhase('reading');
      track('scan_started', { entry: 'label' });
      let base64: string | undefined;
      try {
        const pic = await cameraRef.current?.takePictureAsync({ base64: true, quality: 0.6 });
        base64 = pic?.base64;
      } catch {
        base64 = undefined;
      }
      if (!stillHere()) return;
      if (!base64) {
        // No native camera in dev / capture failed → empty review, hand-enter.
        showToast({ message: t('labelScan.cameraUnavailable'), tone: 'warn' });
        track('scan_failed', { entry: 'label', reason: 'camera_unavailable' });
        setBand('Low');
        setPhase('review');
        return;
      }
      try {
        const reading = await api.scan.label(base64);
        if (!stillHere()) return;
        prefillFrom(reading);
        track('scan_completed', { entry: 'label' });
      } catch (e) {
        if (!stillHere()) return;
        // 402 = out of free scans: surface the paywall, not a generic failure
        // dressed up as a reading problem (audit 2026-08-06).
        if (isUpgradeRequired(e)) {
          track('scan_failed', { entry: 'label', reason: 'quota_exceeded' });
          handleUpgradeRequired(e);
          router.back();
          return;
        }
        // Today's AI allowance is used up: say so with the server's message (as
        // the photo scan does), then still open the empty review, since typing
        // a label in by hand needs no AI.
        if (e instanceof ApiError && e.code === 'ai_daily_limit_reached') {
          showToast({ message: e.message, tone: 'info' });
          track('scan_failed', { entry: 'label', reason: 'quota_exceeded' });
        } else {
          // 503 (no GEMINI key) / offline / network → empty review to hand-enter.
          showToast({ message: t('labelScan.readFailed'), tone: 'warn' });
          track('scan_failed', { entry: 'label', reason: 'read_failed' });
        }
        setBand('Low');
      }
      setPhase('review');
    } finally {
      capturing.current = false;
    }
  };

  // A blank calories, protein, carbs or fat is not known, and would save as 0 nobody read (row 42).
  const figureBlank = [calories, protein, carbs, fat].some((v) => v.trim() === '');

  const save = async () => {
    if (sending.current || figureBlank) return;
    const qty = servings;
    // A blank, unreadable or zero serving size is refused, not logged as 100 g; a negative
    // one reaches the entry limit check below.
    const size = typedNumber(servingSize);
    if (size == null || size === 0) {
      showToast({ message: t('labelScan.servingSizeNeeded'), tone: 'error' });
      return;
    }
    // A negative or unreadable figure reaches the entry limit check below, which refuses it.
    const cal = typedFigure(calories);
    const p = typedFigure(protein);
    const c = typedFigure(carbs);
    const f = typedFigure(fat);
    // An empty or unreadable fibre field is unknown, so it is left out rather than saved as 0 g.
    const fibrePer = typedNumber(fibre);
    const fb = fibrePer == null ? undefined : fibrePer * qty;
    // A typed "1 cup" or "2 tbsp" is stored in ml at Australian sizes, not as
    // 1 g; grams stay grams.
    const serving = servingToCanonical(qty * size, servingUnit);
    // Opened by a link, no tab is under this screen to move the day on at midnight.
    useFoodStore.getState().followToday();
    const body = {
      date: selectedFoodDate(),
      meal_type: mealType,
      food_name: foodName.trim() || t('labelScan.defaultName'),
      quantity: serving.quantity,
      unit: serving.unit,
      // Whole kcal, as the review's total shows it.
      calories: Math.round(cal * qty),
      protein: p * qty,
      carbs: c * qty,
      fat: f * qty,
      fibre: fb,
      source: 'label_scan',
    };
    // The server would refuse it, and offline it would show in the day until then.
    const refused = entryLimitMessage(body);
    if (refused) {
      showToast({ message: t(refused), tone: 'error' });
      return;
    }
    sending.current = true;
    setSubmitting(true);
    // A reply that comes after a sign out or a switch of account belongs to no one on screen:
    // the screen has started afresh by then, so it shows no toast and goes nowhere.
    const session = queueSession();
    const release = () => {
      sending.current = false;
      setSubmitting(false);
    };
    let queuedToast: ToastInput = { message: t('labelScan.savedOffline'), tone: 'success' };
    let row: { id: string } | null;
    try {
      // One idempotency key for this POST and every replay, so a save that timed
      // out after the server stored it is not stored again. No row back: the
      // write is queued (offline, or the session expired), so the hand-typed
      // macros survive (audit 2026-08-06).
      row = await saveFoodLog(
        mealType,
        {
          name: body.food_name,
          quantityG: body.quantity,
          calories: body.calories,
          protein: body.protein,
          carbs: body.carbs,
          fat: body.fat,
          ...(fb != null ? { fibre: fb } : {}),
        },
        body,
        {
          onExpired: () => {
            queuedToast = sessionExpiredToast();
          },
        },
      );
    } catch {
      // Stay on the review screen. This used to navigate away regardless, so a
      // failed save discarded every per-serving macro the user had just typed
      // in by hand, with no retry — the error toast was the only trace.
      if (queueSession() !== session) return release();
      showToast({ message: t('labelScan.saveFailed'), tone: 'error' });
      return release();
    }
    if (queueSession() !== session) return release();
    showToast(row ? { message: t('labelScan.saved'), tone: 'success' } : queuedToast);
    router.replace('/(tabs)/food');
  };

  // --- Initial permission load ---
  if (!permission) {
    return <View style={{ flex: 1, backgroundColor: color.black }} />;
  }

  // --- Reading ---
  if (phase === 'reading') {
    return (
      <View style={{ flex: 1, backgroundColor: color.black, alignItems: 'center', justifyContent: 'center', gap: space.lg }}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color={color.white} />
        <Text variant="callout" color={color.white}>
          {t('labelScan.reading')}
        </Text>
      </View>
    );
  }

  // --- Review (editable, per serving) ---
  if (phase === 'review') {
    const unknownMark = figureText(null, String);
    return (
      <Screen
        title={t('labelScan.reviewTitle')}
        showBack
        backLabel={t('common.cancel')}
        footer={<Button title={t('labelScan.saveButton')} onPress={() => void save()} loading={submitting} disabled={figureBlank} />}
      >
        <Badge label={t(BAND_KEY[band])} icon={band === 'High' ? 'checkmark-circle' : 'information-circle'} />

        <TextField
          label={t('labelScan.foodName')}
          value={foodName}
          onChangeText={setFoodName}
          placeholder={t('labelScan.foodName')}
        />

        <View style={{ flexDirection: 'row', gap: space.md }}>
          <View style={{ flex: 2 }}>
            <TextField label={t('food.servingSize')} value={servingSize} onChangeText={setServingSize} keyboardType="decimal-pad" maxLength={AMOUNT_MAX_LENGTH} />
          </View>
          <View style={{ flex: 1 }}>
            <TextField label={t('exercisePicker.unit')} value={servingUnit} onChangeText={setServingUnit} autoCapitalize="none" />
          </View>
        </View>

        <TextField label={t('labelScan.caloriesPerServing')} value={calories} onChangeText={setCalories} keyboardType="decimal-pad" maxLength={AMOUNT_MAX_LENGTH} placeholder={unknownMark} required />
        <TextField label={t('labelScan.protein')} value={protein} onChangeText={setProtein} keyboardType="decimal-pad" maxLength={AMOUNT_MAX_LENGTH} placeholder={unknownMark} required />
        <TextField label={t('labelScan.carbs')} value={carbs} onChangeText={setCarbs} keyboardType="decimal-pad" maxLength={AMOUNT_MAX_LENGTH} placeholder={unknownMark} required />
        <TextField label={t('labelScan.fat')} value={fat} onChangeText={setFat} keyboardType="decimal-pad" maxLength={AMOUNT_MAX_LENGTH} placeholder={unknownMark} required />
        <TextField label={t('labelScan.fibre')} value={fibre} onChangeText={setFibre} keyboardType="decimal-pad" maxLength={AMOUNT_MAX_LENGTH} placeholder={unknownMark} />

        {figureBlank ? (
          <Text variant="footnote" color={color.secondaryLabel}>
            {t('labelScan.figuresNeeded')}
          </Text>
        ) : null}

        <Stepper
          label={t('recipesList.servingsLabel')}
          value={servings}
          onChange={setServings}
          min={0.5}
          max={20}
          step={0.5}
          formatValue={(v) => formatDecimal(v, 1)}
        />

        <SegmentedField<MealSlot>
          label={t('food.quickAddMeal')}
          value={mealType}
          onChange={setMealType}
          options={SLOTS.map((s) => ({ label: mealSlotName(t, s), value: s }))}
        />

        {/* Live total — recomputed every render from the editable fields. */}
        <View style={{ backgroundColor: surface.card, borderRadius: radius.lg, padding: space.xl, gap: space.xs }}>
          <Text variant="footnote" color={color.gray600}>
            {t('labelScan.total', { servings: formatDecimal(servings, 1) })}
          </Text>
          <Text variant="title3" color={color.black}>
            {t('labelScan.totalKcal', { kcal: totalText(calories, servings) })}
          </Text>
          <Text variant="footnote" color={color.gray600}>
            {t('labelScan.totalMacros', {
              protein: totalText(protein, servings),
              carbs: totalText(carbs, servings),
              fat: totalText(fat, servings),
            })}
          </Text>
        </View>
      </Screen>
    );
  }

  // --- Capture: permission gate (mirrors photo-capture) ---
  if (!permission.granted) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: color.white }}>
        <View style={{ flex: 1, padding: space.lg, alignItems: 'center', justifyContent: 'center', gap: space.md }}>
          <Icon name="camera-outline" size={44} color={color.gray400} />
          <Text variant="title3" color={color.black} style={{ textAlign: 'center' }}>
            {t('camera.accessTitle')}
          </Text>
          <Text variant="callout" color={color.gray500} style={{ textAlign: 'center' }}>
            {t('labelScan.permissionMessage')}
          </Text>
          {permission.canAskAgain ? (
            <Button title={t('camera.allow')} onPress={requestPermission} fullWidth={false} />
          ) : (
            // Permanently denied: iOS silently no-ops requestPermission() after
            // the second denial, so this button did nothing at all and left the
            // user tapping it. Send them to Settings instead.
            <Button title={t('camera.openSettings')} onPress={() => void Linking.openSettings()} fullWidth={false} />
          )}
          <Button title={t('camera.notNow')} variant="tertiary" fullWidth={false} onPress={() => closeOrFallback('/(tabs)/food')} />
        </View>
      </SafeAreaView>
    );
  }

  // --- Capture: viewfinder ---
  return (
    <View style={{ flex: 1, backgroundColor: color.black }}>
      <StatusBar style="light" />
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />
      <CaptureGuidanceOverlay
        shape="rectangle"
        promptKey={STORAGE_KEYS.labelPromptDismissed}
        promptText={t('labelScan.prompt')}
        topOffset={92}
      />

      {/* Header: close (left) + title/subheader, above the overlay chrome. */}
      <SafeAreaView style={{ position: 'absolute', top: 0, left: 0, right: 0 }} edges={['top']}>
        <View style={{ paddingHorizontal: space.md, paddingTop: space.sm }}>
          <Pressable onPress={() => closeOrFallback('/(tabs)/food')} haptic={false} accessibilityLabel={t('common.close')}>
            <Icon name="close" size={30} color={color.white} />
          </Pressable>
        </View>
        <View style={{ alignItems: 'center', paddingHorizontal: space.xl, gap: space.xs, marginTop: space.xs }}>
          <Text variant="title3" color={color.white}>
            {t('labelScan.title')}
          </Text>
          <Text variant="footnote" color={color.white} style={{ textAlign: 'center' }}>
            {t('labelScan.subtitle')}
          </Text>
        </View>
      </SafeAreaView>

      <SafeAreaView style={{ position: 'absolute', bottom: 0, left: 0, right: 0 }} edges={['bottom']}>
        <View style={{ alignItems: 'center', gap: space.md, paddingBottom: space.xl }}>
          <Text variant="footnote" color={color.white}>
            {t('labelScan.tapToCapture')}
          </Text>
          <Pressable
            onPress={() => void capture()}
            accessibilityLabel={t('labelScan.captureLabel')}
            minTapTarget={false}
            style={{
              width: 72,
              height: 72,
              borderRadius: radius.full,
              backgroundColor: color.white,
              borderWidth: 4,
              borderColor: color.gray300,
            }}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}
