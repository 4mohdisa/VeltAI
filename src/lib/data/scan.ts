// Scan mutations — the async seam for the AI/lookup paths. When an image is
// provided, the real backend scan (Gemini) runs and the confirmed result is
// persisted server-side; with no image, or when the backend is unreachable, the
// mock resolution is the offline experience (capture-first UX keeps working).
import { api, ApiError, type FoodLog, type ScanPipelineStart } from '@/lib/api';
import { track } from '@/lib/analytics';
import { activePollers, deleteFoodItem, isFilledText, isPipelineStart, logMeal, queueMealCreate, removedScans, SCAN_CONFIRM_PATH, stopPoller, supersedeFoodEdits, trackScanStart } from './mutations';
import { barcodeProductFromApi, SLOTS } from './mappers';
import { findFoodItem, useFoodStore, type StoredFoodItem } from './foodStore';
import { startScanPoller } from './scanPoller';
import { aiDetectedItems, type DetectedItem } from '@/lib/mock/ai';
import { exampleBarcodeProduct, lookupBarcode, type BarcodeProduct } from '@/lib/food/barcode';
import type { MealSlot } from '@/lib/mock/data';
import type { ScanFeedbackRating } from '@/lib/types';
import { handleUpgradeRequired, isUpgradeRequired } from '@/lib/billing/upgradePrompt';
import { showToast } from '@/components/display/toastStore';
import { devWarn, isDevBuild } from '@/lib/env';
import { newQueueKey } from '@/lib/offline/queue';
import { recordFeatureUse } from '@/lib/feedback/featureUse';
import { entryLimitMessage, type EntryLimitMessage } from '@/lib/food/entryLimits';
import i18n from '@/lib/i18n';
import { isText, listOf, withFields } from './gymShapes';

// In-flight scan chains. Starting a scan is deliberately fire-and-forget — the
// capture screen navigates away immediately and the store row is filled in
// later by the poller — so the caller gets no handle. Retaining one here costs
// nothing at runtime and makes the async surface OBSERVABLE: tests can await
// settlement instead of guessing with a timer, and a future "is a scan still
// running?" UI has something to read. Entries remove themselves on settle.
const inFlightScans = new Set<Promise<void>>();

/** Track a fire-and-forget scan chain. The chain already handles its own
 *  failures; this only records that it is still running. */
function trackScanChain(p: Promise<void>): void {
  const tracked = p.finally(() => {
    inFlightScans.delete(tracked);
  });
  inFlightScans.add(tracked);
}

/** The server refused the scan for the whole day: a 402 (no subscription) or a
 *  429 for a used-up daily AI allowance. The sync endpoint refuses identically,
 *  so falling back would only burn a second refusal. Remove the optimistic
 *  placeholder (there will be no result to fill it) and show the reason: the
 *  paywall for a 402, the server's own message for the daily limit. Returns
 *  false for any other error. */
function scanRefused(localId: string, e: unknown): boolean {
  if (isUpgradeRequired(e)) {
    deleteFoodItem(localId);
    void handleUpgradeRequired(e);
    return true;
  }
  if (e instanceof ApiError && e.code === 'ai_daily_limit_reached') {
    deleteFoodItem(localId);
    showToast({ message: e.message, tone: 'info' });
    return true;
  }
  return false;
}

/** Resolves once every in-flight scan chain has settled, including chains
 *  started by a fallback while we waited. Used by tests to await the real work
 *  rather than racing a timer. */
export async function scanChainsSettled(): Promise<void> {
  while (inFlightScans.size > 0) {
    await Promise.allSettled([...inFlightScans]);
  }
}

/** Where a scan came from. Carried on every event of that scan's lifecycle so
 *  success rate can be read per entry point — a camera scan failing and a label
 *  scan failing are different problems with different fixes. */
export type ScanEntry = 'camera' | 'barcode' | 'label';

// localId → entry point. Written when the scan starts, read by the later
// lifecycle events, deleted when the scan reaches a terminal state. Bounded by
// the number of in-review rows, which the UI already caps.
const scanEntries = new Map<string, ScanEntry>();

/** The entry point a scan started from; defaults to camera for rows that
 *  predate the map (a scan already in review across a hot reload). */
export function scanEntryOf(localId: string): ScanEntry {
  return scanEntries.get(localId) ?? 'camera';
}

// The AI estimate captured when a scan lands in 'ready', keyed by local item id.
// saveScannedItem reads it to send the ORIGINAL side of a /correction (the store
// row holds the user's CORRECTED name/weight by then). Session-lived; entries are
// deleted on save/discard, and a missing entry just skips the correction call.
type ScanEstimate = {
  name: string;
  weightG: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  macroSource: string;
  readyAt: number;
  slot: MealSlot;
};
const scanEstimates = new Map<string, ScanEstimate>();

/** Sign-out: stop every poller and forget the scans under review or just removed. */
export function resetScans(): void {
  [...activePollers.keys()].forEach(stopPoller);
  removedScans.clear();
  scanEntries.clear();
  scanEstimates.clear();
}

const ANALYZE_MS = 1600;
const LOOKUP_MS = 900;

/** Meal slot inferred from the current time (capture-first logging). */
export function slotForNow(date = new Date()): MealSlot {
  const h = date.getHours();
  if (h < 11) return 'Breakfast';
  if (h < 15) return 'Lunch';
  if (h < 17) return 'Snacks';
  return 'Dinner';
}

/** The meal a route asked for (e.g. ?slot=Dinner from "Add to dinner"), else the meal for now. */
export function slotFromParam(param: string | undefined, date = new Date()): MealSlot {
  return SLOTS.includes(param as MealSlot) ? (param as MealSlot) : slotForNow(date);
}

const toItem = (d: DetectedItem) => ({
  name: d.name,
  quantityG: d.quantityG,
  calories: d.calories,
  protein: d.protein,
  carbs: d.carbs,
  fat: d.fat,
  confidence: d.confidence,
});

const pendingPlaceholder = { name: 'Analyzing…', quantityG: 0, calories: 0, protein: 0, carbs: 0, fat: 0 };

// What the review row reads of a 'ready' log or a sync /api/scan answer; anything
// else would put undefined in the row (and, for the sync answer, on the server).
const isReadyLog = withFields({
  food_name: isFilledText,
  quantity: (v) => v == null || Number.isFinite(v),
  calories: Number.isFinite,
  protein: Number.isFinite,
  carbs: Number.isFinite,
  fat: Number.isFinite,
});

/** Wait for the pipeline to take a scan, then poll its server row. A row removed
 *  before that answer is not polled: deleteFoodItem deletes it on the server. */
async function followPipeline(id: string, started: Promise<ScanPipelineStart>): Promise<void> {
  trackScanStart(id, started);
  const answer = await started;
  if (!findFoodItem(id)) return;
  if (!isPipelineStart(answer)) {
    updateFoodLogStatus(id, 'failed');
    return;
  }
  const { log_id, scan_session_id } = answer;
  // Row stays 'analyzing'; remember the session AND the server row id
  // (serverLogId is what deleteFoodItem deletes), then poll for 'ready'.
  useFoodStore.getState().updateScannedItem(id, { scanSessionId: scan_session_id, serverLogId: log_id });
  const stop = startScanPoller(
    log_id,
    (log) => {
      activePollers.delete(id);
      updateFoodLogStatus(id, 'ready', log);
    },
    () => {
      activePollers.delete(id);
      updateFoodLogStatus(id, 'failed');
    },
  );
  activePollers.set(id, stop);
}

/**
 * Capture-first photo scan: immediately logs a PENDING row to today's slot (it
 * renders as an analyzing skeleton). With `imageBase64` the ASYNC pipeline
 * (POST /api/scan/pipeline) runs: the row stays 'analyzing' while a poller
 * watches the server food_log, then flips to 'ready' for REVIEW (not
 * auto-confirmed — saveScannedItem confirms on the user's "Save all"). If the
 * pipeline is unavailable (503 = no GEMINI_API_KEY, or unreachable) it falls
 * back to the old synchronous /api/scan and confirms directly (no review),
 * preserving no-key behaviour. The mock path (no image — the camera doesn't
 * capture frames yet) keeps the offline experience working. Logs to `slot`,
 * the meal for now when absent. Returns the slot.
 */
export function startPhotoScan(
  imageBase64?: string,
  mimeType = 'image/jpeg',
  entry: ScanEntry = 'camera',
  slot: MealSlot = slotForNow(),
): MealSlot {
  track('scan_started', { entry });

  if (imageBase64) {
    const id = logMeal(slot, pendingPlaceholder, 'photo', true);
    scanEntries.set(id, entry);
    trackScanChain(
      followPipeline(id, api.scan.pipeline(imageBase64, mimeType))
      .catch((e: unknown) => {
        if (scanRefused(id, e)) return;
        // Pipeline unavailable (503 no key / unreachable) → old sync endpoint.
        devWarn('[scan] pipeline unavailable, falling back to sync scan:', e);
        fallbackSyncScan(id, slot, imageBase64, mimeType);
      }),
    );
    return slot;
  }

  // No image. In a RELEASE build this must write NOTHING: the caller reaches
  // here only when the capture itself failed, and the mock path below logs
  // three invented foods ('Chicken stir-fry 420 kcal', …) into the user's real
  // log after a fake 'analyzing' delay. That is fabricated data presented as
  // the user's own — App Store 2.1 — so it is dev-only.
  if (!isDevBuild()) return slot;

  // Mock path — one pending placeholder per detected item (skeleton rows).
  const ids = aiDetectedItems.map(() => logMeal(slot, pendingPlaceholder, 'photo', true));
  setTimeout(() => {
    const resolve = useFoodStore.getState().resolvePending;
    aiDetectedItems.forEach((d, i) => resolve(ids[i], toItem(d)));
  }, ANALYZE_MS);
  return slot;
}

/**
 * Multi-angle scan (Phase 13): 1–3 shots with angle hints. One shot delegates to
 * the single-image path; more go through the reconciling pipeline. Same pending
 * row + poller + fallback contract as startPhotoScan, and the same `slot` default.
 */
export function startMultiPhotoScan(
  images: { image_base64: string; mime_type?: string; angle: 'top' | 'side' | 'oblique' }[],
  slot: MealSlot = slotForNow(),
): MealSlot {
  if (images.length <= 1) {
    return startPhotoScan(images[0]?.image_base64, images[0]?.mime_type ?? 'image/jpeg', 'camera', slot);
  }
  track('scan_started', { entry: 'camera' });
  const id = logMeal(slot, pendingPlaceholder, 'photo', true);
  scanEntries.set(id, 'camera');
  trackScanChain(
    followPipeline(id, api.scan.pipelineMulti(images))
    .catch((e: unknown) => {
      if (scanRefused(id, e)) return;
      // Multi endpoint unavailable → degrade to the single-image path with the
      // primary (top) shot; never lose the capture.
      devWarn('[scan] multi pipeline unavailable, falling back:', e);
      const primary = images.find((im) => im.angle === 'top') ?? images[0];
      fallbackSyncScan(id, slot, primary.image_base64, primary.mime_type ?? 'image/jpeg');
    }),
  );
  return slot;
}

/**
 * Apply a scan status transition (driven by the poller) onto the local review
 * row. `localId` is the local store row (not the server log id). On 'ready' the
 * completed food_log fills the row and marks it for review, snapshotting the AI
 * estimate for a later /correction. On 'failed' the row surfaces the
 * ScanFailedCard.
 */
export function updateFoodLogStatus(
  localId: string,
  status: 'ready' | 'failed',
  log?: FoodLog | null,
  reason = 'pipeline_failed',
): void {
  const store = useFoodStore.getState();
  const entry = scanEntryOf(localId);
  if (status === 'ready' && log && isReadyLog(log)) {
    // Every scan that reaches a usable estimate, whatever the entry point. The
    // pair (scan_started, scan_completed) is what makes success rate answerable
    // — before this, a scan that died in the poller emitted nothing at all.
    track('scan_completed', { entry });
    const qty = log.quantity ?? 0;
    const score = log.scan_results?.confidence?.score;
    store.resolvePending(localId, {
      name: log.food_name,
      quantityG: qty,
      calories: log.calories,
      protein: log.protein,
      carbs: log.carbs,
      fat: log.fat,
      confidence: typeof score === 'number' ? score / 100 : undefined, // row confidence is 0..1
    });
    // Multi-angle metadata (absent on single-shot scans). The alternate total
    // is the sum of the disagreeing angle's estimates, for the pick-one UI.
    const sr = log.scan_results;
    const altWeight = sr?.alternate_estimates?.reduce((a, e) => a + (e.weight_g ?? 0), 0);
    // Repeat-meal match (signal 5): total typical weight backs the one-tap accept.
    const matched = sr?.matched_meal;
    const matchedTotal = matched ? Object.values(matched.typical_weights).reduce((a, w) => a + w, 0) : 0;
    store.updateScannedItem(localId, {
      status: 'ready',
      scanSessionId: sr?.scan_session_id,
      estimatedWeightG: qty,
      // The pipeline's own verdict. These travelled over the wire on every poll
      // and were thrown away here, so the review card had to invent a breakdown.
      confidenceLabel: sr?.confidence?.label,
      confidenceFactors: sr?.confidence?.factors,
      angleAgreement: sr?.angle_agreement ?? undefined,
      needsConfirmation: sr?.needs_user_confirmation || undefined,
      reconciliationNote: sr?.reconciliation_note || undefined,
      alternateWeightG: altWeight && altWeight > 0 ? altWeight : undefined,
      matchedMealName: matched?.name,
      matchedMealWeightG: matchedTotal > 0 ? matchedTotal : undefined,
    });
    const slot = findFoodItem(localId)?.slot ?? slotForNow();
    scanEstimates.set(localId, {
      name: log.food_name,
      weightG: qty,
      calories: log.calories,
      protein: log.protein,
      carbs: log.carbs,
      fat: log.fat,
      macroSource: 'pipeline',
      readyAt: Date.now(),
      slot,
    });
    return;
  }
  // 'failed' (or 'ready' with no usable payload): surface the failed card, keep the row.
  // The reason is a fixed tag, never a server message — an error string can
  // carry a food name or an id, and nothing free-text may enter an event.
  track('scan_failed', { entry, reason: status === 'ready' ? 'empty_result' : reason });
  store.resolvePending(localId, { name: 'Scan failed', quantityG: 0, calories: 0, protein: 0, carbs: 0, fat: 0 });
  store.setItemStatus(localId, 'failed');
}

/**
 * Fallback when the async pipeline is unavailable: run the synchronous
 * /api/scan and confirm the result directly (no review step), so a no-key /
 * degraded backend still produces a usable log. If the sync call also fails, or
 * answers past the per-entry bound, the row flips to 'failed'. A row removed before the scan, or before its answer,
 * is not saved; /api/scan makes no food row, so there is none to delete.
 */
function fallbackSyncScan(localId: string, slot: MealSlot, imageBase64: string, mimeType: string): void {
  if (!findFoodItem(localId)) return;
  trackScanChain(
    api.scan
    .analyze(imageBase64, mimeType)
    .then((r) => {
      const found = findFoodItem(localId);
      if (!found) return;
      if (!isReadyLog(r)) {
        updateFoodLogStatus(localId, 'failed', null, 'empty_result');
        return;
      }
      const quantity = r.quantity ?? 0;
      // No review step comes after this answer, so the per-entry bound is held here.
      const refused = entryLimitMessage({ ...r, quantity });
      if (refused) {
        showToast({ message: i18n.t(refused), tone: 'error' });
        updateFoodLogStatus(localId, 'failed', null, 'over_limit');
        return;
      }
      const store = useFoodStore.getState();
      store.resolvePending(localId, {
        name: r.food_name,
        quantityG: quantity,
        calories: r.calories,
        protein: r.protein,
        carbs: r.carbs,
        fat: r.fat,
        confidence: r.confidence,
      });
      const queueKey = newQueueKey();
      store.updateScannedItem(localId, { status: 'confirmed', scanSessionId: r.scan_session_id, queueKey });
      // The sync fallback both completes and confirms in one step (no review).
      track('scan_completed', { entry: scanEntryOf(localId) });
      track('scan_confirmed', { entry: scanEntryOf(localId) });
      recordFeatureUse('photo_scan');
      scanEntries.delete(localId);
      queueMealCreate(localId, queueKey, SCAN_CONFIRM_PATH, {
        date: found.day,
        meal_type: slot,
        food_name: r.food_name,
        quantity,
        unit: r.unit || 'g',
        calories: r.calories,
        protein: r.protein,
        carbs: r.carbs,
        fat: r.fat,
        fibre: r.fibre,
        scan_session_id: r.scan_session_id,
      });
    })
    .catch((e: unknown) => {
      if (scanRefused(localId, e)) return;
      devWarn('[scan] pipeline + sync fallback both failed:', e);
      updateFoodLogStatus(localId, 'failed', null, 'pipeline_and_sync_failed');
    }),
  );
}

/** A barcode lookup's outcome. 'notFound' means the database answered and has
 *  no such product (404 or an empty result); 'failed' means it could not be
 *  asked (offline, timeout, 5xx), which is a network problem, not a miss. */
export type BarcodeLookup =
  | { status: 'found'; product: BarcodeProduct }
  | { status: 'notFound' }
  | { status: 'failed' };

/** Barcode lookup — backend (Open Food Facts / USDA) first, mock DB fallback.
 *  `code` is required: callers must pass the actually-scanned barcode through
 *  (a silent default here once sent every lookup to one hardcoded product). */
// A 2xx of another shape would open a nameless sheet, or throw in the mapping and leave
// the lookup unanswered; it is a failed lookup instead, which offers Retry.
const isBarcodeAnswer = withFields({ food_name: isText, missing: (v) => v == null || listOf(isText)(v) });

export function lookupBarcodeResult(code: string): Promise<BarcodeLookup> {
  // A barcode lookup is a scan from the user's point of view, so it reports the
  // same lifecycle — otherwise "scan success rate" silently means "camera scan
  // success rate" and the entry point with its own failure mode (product simply
  // not in the database) is invisible. The code itself is NEVER an event
  // property: it identifies a specific product the user ate.
  track('scan_started', { entry: 'barcode' });
  const notFound = (): BarcodeLookup => {
    track('scan_failed', { entry: 'barcode', reason: 'not_found' });
    return { status: 'notFound' };
  };
  const failed = (): BarcodeLookup => {
    track('scan_failed', { entry: 'barcode', reason: 'lookup_error' });
    return { status: 'failed' };
  };
  return api.foodSearch.barcode(code).then(
    (r): BarcodeLookup => {
      if (!r) return notFound();
      if (!isBarcodeAnswer(r)) return failed();
      track('scan_completed', { entry: 'barcode' });
      return { status: 'found', product: barcodeProductFromApi(r) };
    },
    async (e: unknown): Promise<BarcodeLookup> => {
      const miss = e instanceof ApiError && e.status === 404;
      // The mock DB has ONE product in it. In a release build, falling back to
      // it means scanning that single real-world barcode while the backend is
      // down returns invented Chobani macros presented as a database hit. Dev
      // keeps it so the flow is demoable; release reports a 404 as not found and
      // anything else as a failure, so the caller can say "we could not reach
      // the server" instead of "not found".
      if (!isDevBuild()) {
        return miss ? notFound() : failed();
      }
      await new Promise((r) => setTimeout(r, LOOKUP_MS));
      const product = await lookupBarcode(code);
      return product ? { status: 'found', product } : notFound();
    },
  );
}

/** The product, or null for any miss or failure (callers that need to tell a
 *  network failure from an unknown product use lookupBarcodeResult). */
export function lookupBarcodeAsync(code: string): Promise<BarcodeProduct | null> {
  return lookupBarcodeResult(code).then((r) => (r.status === 'found' ? r.product : null));
}

// --- Scan review: save / discard / feedback ---------------------------------

const warn = (label: string) => (e: unknown) => {
  devWarn(`[scan] ${label}:`, e);
};

// Macros were kept fixed at the estimate weight while reviewing; scale to the
// chosen weight exactly once, at save, so there's no repeated-rounding drift.
function scaledMacros(item: StoredFoodItem) {
  const est = item.estimatedWeightG && item.estimatedWeightG > 0 ? item.estimatedWeightG : item.quantityG || 1;
  const factor = item.quantityG / est;
  return {
    calories: Math.round(item.calories * factor),
    protein: Math.round(item.protein * factor),
    carbs: Math.round(item.carbs * factor),
    fat: Math.round(item.fat * factor),
  };
}

/** Why the server's per-entry bound would refuse a reviewed scan row at its chosen
 *  weight, or null when it would take it. */
export function scanEntryLimitMessage(itemId: string): EntryLimitMessage | null {
  const found = findFoodItem(itemId);
  return found ? entryLimitMessage({ ...scaledMacros(found.item), quantity: found.item.quantityG }) : null;
}

/**
 * Persist a reviewed scan row. Scales the stored (per-estimate) macros to the
 * user's chosen weight, records a /correction when the name or weight changed
 * from the AI estimate (best-effort), then /confirm persists it and the row
 * flips to 'confirmed' (queueMealCreate swaps the server id onto the row).
 * The row is updated before the answer, so the app works with no backend; only a
 * refused confirm puts it back under review.
 */
export function saveScannedItem(itemId: string): void {
  stopPoller(itemId); // ready by now, but never leave a poll running
  const found = findFoodItem(itemId);
  if (!found) return;
  const { item, slot, day } = found;

  const scaled = scaledMacros(item);

  const snapshot = scanEstimates.get(itemId);
  if (item.scanSessionId && snapshot) {
    const changed = snapshot.name !== item.name || snapshot.weightG !== item.quantityG;
    if (changed) {
      track('scan_corrected', { entry: scanEntryOf(itemId) });
      api.scan
        .correction({
          scan_session_id: item.scanSessionId,
          food_name_original: snapshot.name,
          food_name_corrected: item.name,
          weight_original_g: snapshot.weightG,
          weight_corrected_g: item.quantityG,
          calories_original: snapshot.calories,
          calories_corrected: scaled.calories,
          protein_original: snapshot.protein,
          protein_corrected: scaled.protein,
          carbs_original: snapshot.carbs,
          carbs_corrected: scaled.carbs,
          fat_original: snapshot.fat,
          fat_corrected: scaled.fat,
          time_to_correction_seconds: Math.max(0, Math.round((Date.now() - snapshot.readyAt) / 1000)),
          macro_source_original: snapshot.macroSource,
        })
        .catch(warn('correction failed'));
    }
  }

  // Apply the final macros + 'confirmed' status locally (now counts toward totals).
  const queueKey = newQueueKey();
  // The confirm rewrites the server row, so its version no longer holds. The answer
  // brings the new one (queueMealCreate).
  supersedeFoodEdits(itemId);
  useFoodStore.getState().updateScannedItem(itemId, { ...scaled, status: 'confirmed', queueKey, version: undefined });
  track('scan_confirmed', { entry: scanEntryOf(itemId) });
  recordFeatureUse('photo_scan');
  scanEntries.delete(itemId);

  // Persist. Offline, or with an expired session, the confirm is queued; a refusal puts
  // the row back under review.
  queueMealCreate(itemId, queueKey, SCAN_CONFIRM_PATH, {
    date: day,
    meal_type: slot,
    food_name: item.name,
    quantity: item.quantityG,
    unit: 'g',
    calories: scaled.calories,
    protein: scaled.protein,
    carbs: scaled.carbs,
    fat: scaled.fat,
    scan_session_id: item.scanSessionId,
  });

  scanEstimates.delete(itemId);
}

/** Drop a reviewed/failed/analyzing scan row without saving it.
 *  deleteFoodItem reports the discard, as it does for a swipe.
 *
 *  The server row DIES there too (audit 2026-08-06): the pipeline created a
 *  real food_logs row for this scan, and pre-audit nothing deleted it, so the
 *  estimate the user explicitly rejected resurrected as a review card on the
 *  next refresh — and, once 'ready', sat in the log forever. */
export function discardScannedItem(itemId: string): void {
  // A second tap on Discard finds the row gone, and is not another discard.
  if (deleteFoodItem(itemId)) track('scan_discarded', { entry: scanEntryOf(itemId) });
  scanEstimates.delete(itemId);
  scanEntries.delete(itemId);
}

/** Send the one-tap accuracy rating for a scan session (best-effort). */
export function submitScanFeedback(scanSessionId: string, rating: ScanFeedbackRating): void {
  if (!scanSessionId) return;
  api.scan.feedback(scanSessionId, rating).catch(warn('feedback failed'));
}

export { exampleBarcodeProduct };
