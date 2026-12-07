// Mutations — imperative writes through the data seam, mirroring React Query's
// `mutate`. Each performs the optimistic local store update first (the app must
// keep working with no backend), then fires the corresponding API call in the
// background; failures are logged and the local state stands.
import { api, ApiError, type FoodLog, type FoodLogInput, type FoodLogPatch, type Goals, type Onboarding, type GymExerciseInput, type GymSessionInput, type Recipe, type SavedFoodInput, type WeeklySchedule, type ScanConfirmInput, type ScanPipelineStart } from '@/lib/api';
import { showToast } from '@/components/display/toastStore';
import { track } from '@/lib/analytics';
import { sessionExpiredToast } from '@/lib/auth/sessionExpiredToast';
import i18n from '@/lib/i18n';
import { amendQueued, beginWrite, discardQueued, enqueue, isRetryable, keepWrite, loadQueue, newQueueKey, onCreated, onEditedLanded, onRefused, onReplay, queueAccount, queuedWrites, queueSession, rebaseQueued, runOrQueue, runOrQueueSequence, whenLanded, type WriteOwner } from '@/lib/offline/queue';
import { goalsFromApi, isServerId, logFromQueued, logInputFromItem, logPatchFromItem, mealsFromLogs, savedFoodFromApi, savedInputFromApp, sessionFromQueued, sessionsFromApi, todayISO } from './mappers';
import { storeInSession } from './session';
import { countsInTotals, findFoodItem, useFoodStore, type NewFoodItem, type StoredFoodItem, type StoredMeal } from './foodStore';
import { currentStreak, markToday, newTodaySession, useGymStore } from './gymStore';
import { useUserStore, type UserProfile } from './userStore';
import { deriveGoals, goalForDerivation, goalTypeOf, type PlanGoal } from '@/lib/goals/derive';
import { useSettingsStore } from '@/lib/settings/store';
import type { ActivityLevel, CuisineType, DietaryRequirement } from '@/lib/types';
import type { EntryMethod, MealSlot, SavedFood } from '@/lib/mock/data';
import { devWarn } from '@/lib/env';
import { recordFeatureUse } from '@/lib/feedback/featureUse';
import { entryLimitMessage, type EntryLimitMessage } from '@/lib/food/entryLimits';
import { isText, withFields } from './gymShapes';
import { INCH_TO_CM, LB_TO_KG } from '@/lib/units';

const food = () => useFoodStore.getState();
const gym = () => useGymStore.getState();

/** Background sync: local state already updated; API failure is non-fatal. */
const sync = (p: Promise<unknown>) =>
  p.catch((e: unknown) => {
    devWarn('[data] background sync failed:', e);
  });

// After a successful create, swap the optimistic local id for the server row id
// so later edits/deletes address the real row, and keep the version it answered
// with, if any, for the first edit to carry. A screen opened before the swap
// still holds the local id, so it is remembered for editFoodItem/deleteFoodItem.
const landedMealIds = new Map<string, string>();
const currentMealId = (id: string) => landedMealIds.get(id) ?? id;
export type CreatedMeal = { id: string; version?: string };
export const swapMealItemId = (localId: string, { id, version }: CreatedMeal) => {
  landedMealIds.set(localId, id);
  food().replaceItemId(localId, id, version);
};

const swapSavedId = (localId: string, serverId: string) =>
  useFoodStore.setState((s) => ({
    savedFoods: s.savedFoods.map((f) => (f.id === localId ? { ...f, id: serverId } : f)),
  }));

// A refresh can read the server's row before the create answers, so the local row
// takes its place rather than sitting beside it.
const swapGymSessionId = (localId: string, serverId: string) => {
  const create = gymSessionCreates.get(localId);
  if (create) create.rowId = serverId;
  useGymStore.setState((s) =>
    s.sessions.some((x) => x.id === localId)
      ? { sessions: s.sessions.filter((x) => x.id !== serverId).map((x) => (x.id === localId ? { ...x, id: serverId } : x)) }
      : s,
  );
};

// In-flight creates, keyed by local id. Edits/deletes racing the create's server
// round-trip await the promise and target the resolved server id instead of being
// dropped; hydration (hooks.ts) uses the map to keep unsynced rows across a fetch.
// The stored promise never rejects — it resolves null when the create failed.
// ponytail: entries are kept for the whole session (stale-closure ops still resolve); memory is trivial.
const pendingMealCreates = new Map<string, Promise<string | null>>();
const pendingSavedCreates = new Map<string, Promise<string | null>>();

/** One gym session create. `rowId` is its store row's current id; a queued create
 *  is found in the offline queue by `body`, the object it was queued with. */
type GymSessionCreate = { rowId: string; body: GymSessionInput; inFlight: boolean };
const gymSessionCreates = new Map<string, GymSessionCreate>();

const trackCreate = (pending: Map<string, Promise<string | null>>, localId: string, create: Promise<string | null>) =>
  pending.set(
    localId,
    create.catch((e: unknown) => {
      devWarn('[data] background sync failed:', e);
      return null;
    }),
  );

/** Register a meal-item create round-trip: swaps the server id onto the local row
 *  on success and lets racing edits/deletes await it. A failure only warns and
 *  never propagates to the caller.
 *  A null row means "queued for replay" (see queueMealCreate): the local id stands until
 *  the flush lands, and hydration keeps the row because hasPendingCreate is true. */
const registerMealCreate = (localId: string, create: Promise<CreatedMeal | null>) =>
  trackCreate(
    pendingMealCreates,
    localId,
    create.then((row) => {
      if (!row?.id) return null;
      swapMealItemId(localId, row);
      return row.id;
    }),
  );

/** Scans removed whose discard signal is not sent yet, as they were on screen, by
 *  local id. A sign out forgets them (resetScans). */
export const removedScans = new Map<string, StoredFoodItem>();
const discardedSessions = new Set<string>();

/** Phase 13 signal 6: an outright discard is the strongest negative signal, so report
 *  it (best-effort, once per scan session) and the capture conditions that produce
 *  useless scans get learned. It changes neither the row nor the session's log. */
const sendDiscardSignal = (itemId: string, sessionId?: string): void => {
  const item = removedScans.get(itemId);
  removedScans.delete(itemId);
  const session = sessionId ?? item?.scanSessionId;
  if (!item || !session || discardedSessions.has(session)) return;
  discardedSessions.add(session);
  sync(
    api.scan.correction({
      scan_session_id: session,
      correction_type: 'discard',
      food_name_original: item.name,
      food_name_corrected: '',
      weight_original_g: item.estimatedWeightG ?? 0,
      weight_corrected_g: 0,
      calories_original: item.calories,
      calories_corrected: 0,
      protein_original: item.protein,
      protein_corrected: 0,
      carbs_original: item.carbs,
      carbs_corrected: 0,
      fat_original: item.fat,
      fat_corrected: 0,
      time_to_correction_seconds: 0,
      macro_source_original: 'pipeline',
    }),
  );
};

/** A scan the server has as the user's food: not under review, no confirm to land. */
const isKeptFood = (itemId: string, { pending, status, queueKey }: StoredFoodItem): boolean =>
  !pending &&
  status !== 'analyzing' &&
  countsInTotals({ status }) &&
  (!queueKey || [...landedMealIds.values()].includes(itemId));

/** Report a removed scan: now, or once the pipeline start or confirm in flight for it
 *  is answered. Removing food the user kept says nothing about its scan. */
const reportRemovedScan = (itemId: string, item: StoredFoodItem): void => {
  if (isKeptFood(itemId, item)) return;
  removedScans.set(itemId, item);
  const inFlight = pendingMealCreates.get(itemId);
  if (inFlight) sync(inFlight.then(() => sendDiscardSignal(itemId)));
  else sendDiscardSignal(itemId);
};

export const isFilledText = (v: unknown) => isText(v) && v !== '';
/** A start answer with no row to poll would show 'Analyzing…' until the poller's deadline. */
export const isPipelineStart = withFields({ log_id: isFilledText });

/** A pipeline scan waiting for its server row: removing the scan meanwhile deletes
 *  that row, and reports the discard, once it is known. Forgotten on the answer, which
 *  gives the row to the scan; an answer with no row gives none. */
export const trackScanStart = (localId: string, started: Promise<ScanPipelineStart>): void => {
  const create = started.then(
    (scan) => {
      if (!isPipelineStart(scan)) return null;
      sendDiscardSignal(localId, scan.scan_session_id);
      return scan.log_id;
    },
    () => null,
  );
  pendingMealCreates.set(localId, create);
  sync(create.then(() => pendingMealCreates.delete(localId)));
};

/** Active status pollers keyed by the LOCAL review-row id, so a save or a delete can
 *  cancel a still-running poll. Pollers also end themselves (scanPoller.ts). */
export const activePollers = new Map<string, () => void>();
export const stopPoller = (localId: string): void => {
  activePollers.get(localId)?.();
  activePollers.delete(localId);
};

/** True while (or after) a create for this local id is being synced — hydration
 *  keeps these rows since the server list can't include them yet. */
export const hasPendingCreate = (id: string): boolean => pendingMealCreates.has(id) || pendingSavedCreates.has(id);

/** Register a gym session's create → exercises → complete sequence: swaps the
 *  server id onto the local session row when it lands at once. A queued one swaps
 *  through its onLanded. */
const registerGymSessionCreate = (localId: string, body: GymSessionInput, sequence: Promise<{ id: string } | null>) => {
  const create: GymSessionCreate = { rowId: localId, body, inFlight: true };
  gymSessionCreates.set(localId, create);
  sync(
    sequence
      .then((row) => {
        if (row) swapGymSessionId(localId, row.id);
      })
      .finally(() => {
        create.inFlight = false;
      }),
  );
};

/** The gym session creates the server may not have yet: on the wire, or queued
 *  with the create itself still to run. Hydration keeps their rows. */
export const unsyncedGymSessionCreates = (): GymSessionCreate[] => {
  const queued = new Set(queuedWrites(GYM_SESSIONS_PATH).flatMap((m) => (m.serverId ? [] : [m.body])));
  return [...gymSessionCreates.values()].filter((c) => c.inFlight || queued.has(c.body));
};

/** True while a gym session for this day waits in the queue. */
export const gymSessionQueuedFor = (day: string): boolean =>
  queuedWrites(GYM_SESSIONS_PATH).some((m) => (m.body as GymSessionInput).date === day);

// Counted once the server has it, so a workout still queued, or refused, is not.
onCreated((m) => {
  if (m.path === GYM_SESSIONS_PATH) track('workout_logged');
});

// A gym session the server refused, queued or on its first try, never happened
// there, so it leaves the store too. With a server id it was saved, and only an
// exercise was refused.
onRefused((m, replayed) => {
  if (m.path === FOOD_EDIT_PATH) {
    const id = m.idempotencyKey;
    holdEdit(id, undefined);
    sync(hydrateFoodLog(findFoodItem(id)?.day));
    return;
  }
  if (m.path === FOOD_DELETE_PATH) {
    const { id, day } = m.body as FoodDelete;
    markDeleted(id, false);
    sync(hydrateFoodLog(day));
    return;
  }
  // The flush has said it was refused: the dish comes back now, not at the next refresh.
  if (m.path === SAVED_DELETE_PATH) {
    sync(hydrateSavedFoods());
    return;
  }
  if (m.path === SCAN_CONFIRM_PATH) {
    reviewAgain(m.idempotencyKey);
    sync(hydrateFoodLog((m.body as ScanConfirmInput).date));
    return;
  }
  if (m.path !== GYM_SESSIONS_PATH || m.serverId) return;
  const { date } = m.body as GymSessionInput;
  gymSessionCreates.delete(m.idempotencyKey);
  gym().removeSession(m.idempotencyKey, date, gymSessionQueuedFor(date));
  if (!replayed) showToast({ message: i18n.t('gymSession.refused'), tone: 'error' });
});

/** Put back the queued gym sessions a restart dropped from the store: each one's row
 *  under its own local id, its calendar day, and today's logged flag. The streak's
 *  counts stay the server's. Call loadQueue first. */
export const showQueuedGymSessions = (): void => {
  const queued = queuedWrites(GYM_SESSIONS_PATH);
  const { sessions, loggedDays, streak } = gym();
  const shown = new Set(sessions.map((x) => x.id));
  // A row still under its local id may already have a server id on its write.
  const missing = queued.filter((m) => !shown.has(m.idempotencyKey) && !(m.serverId && shown.has(m.serverId)));
  if (missing.length === 0) return;
  const rows = missing.map(sessionFromQueued);
  const days = [...loggedDays];
  for (const r of rows) {
    if (!days.some((d) => d.date === r.date)) days.push({ date: r.date, minutes: r.duration_minutes });
  }
  const today = todayISO();
  useGymStore.setState({
    sessions: [...sessionsFromApi(rows).reverse(), ...sessions],
    loggedDays: days,
    ...(rows.some((r) => r.date === today) ? { streak: markToday(streak) } : {}),
  });
  missing.forEach((m, i) => {
    if (m.serverId) return;
    const { id } = rows[i];
    gymSessionCreates.set(id, { rowId: id, body: m.body as GymSessionInput, inFlight: false });
    whenLanded<{ id: string }>(m, (row) => swapGymSessionId(id, row.id));
  });
};

/** Run `op` against the row's server id: directly for server ids, after the
 *  in-flight create resolves for local ids. Skipped (with a warn) when the
 *  create failed OR was queued — there is no server row to address yet, other than
 *  `knownId`, the one a scan was made under — and handed to
 *  `keep` when its account is no longer signed in by then. A queued food log is changed in the queue
 *  instead (withQueueKey). */
const withServerId = (
  pending: Map<string, Promise<string | null>>,
  id: string,
  op: (serverId: string) => Promise<unknown>,
  knownId?: string,
  keep?: (serverId: string, by: WriteOwner) => Promise<void>,
) => {
  const inFlight = pending.get(id);
  if (inFlight) {
    const by = beginWrite();
    sync(
      inFlight.then((landedId) => {
        const serverId = landedId ?? knownId;
        const left = queueAccount() !== by.account;
        if (serverId) return left ? keep?.(serverId, by) : op(serverId);
        if (__DEV__) console.warn('[data] create never synced; skipping server op for', id);
      }),
    );
  } else {
    const serverId = isServerId(id) ? id : knownId;
    if (serverId) sync(op(serverId));
  }
};

/** Run `op` on the food row's queued write, if it has one: once its first save is
 *  decided when that is still in flight, else now. */
const withQueueKey = (itemId: string, op: (queueKey: string) => Promise<void>) => {
  const queueKey = findFoodItem(itemId)?.item.queueKey;
  if (!queueKey) return;
  const inFlight = pendingMealCreates.get(itemId);
  sync(inFlight ? inFlight.then(() => op(queueKey)) : op(queueKey));
};

// An edited write whose server row lacks the edit gets it as a PATCH. A scan confirm
// always does: it answers with the body it was sent, even when the row was saved
// before the edit and nothing was written.
onEditedLanded((row, edits, path) => {
  // A saved dish's create carries its edits in its body: it lands with them.
  if (path === SAVED_FOODS_PATH) return;
  const held: Record<string, unknown> = row;
  const missing = Object.entries(edits).filter(
    ([field, value]) => path === SCAN_CONFIRM_PATH || (field in held && held[field] !== value),
  );
  if (missing.length > 0) sync(saveFoodEdit(row.id, Object.fromEntries(missing)));
});

// --- Food log ---
export const FOOD_LOGS_PATH = '/api/food/logs';
/** The queue path of an edit to a server row. Its queue key is the row's id, so a
 *  row has one queued edit at most. */
const FOOD_EDIT_PATH = `${FOOD_LOGS_PATH}/{id}`;
/** The queue path of a delete of a server row. */
const FOOD_DELETE_PATH = `${FOOD_EDIT_PATH}#delete`;
type FoodDelete = { id: string; day?: string };
/** Ignores the idempotency key: the scan session is what keeps a replay to one row. */
export const SCAN_CONFIRM_PATH = '/api/scan/confirm';

/** The server refused the confirm a scan was saved with, so it is under review again, as
 *  it is on screen. True when it was still there. */
const reviewAgain = (queueKey: string): boolean => {
  const item = Object.values(food().byDate)
    .flatMap((meals) => meals.flatMap((m) => m.items))
    .find((it) => it.queueKey === queueKey && it.status === 'confirmed');
  if (!item) return false;
  pendingMealCreates.delete(item.id);
  // Its macros are for the weight it has now, so the next save must not scale them.
  food().updateScannedItem(item.id, { status: 'ready', queueKey: undefined, estimatedWeightG: item.quantityG });
  return true;
};

/**
 * Save a row already in the store, under the queue key it carries.
 *
 * Through the offline queue, NOT a plain POST: the food store has no
 * cross-restart persistence, so a write the backend refuses (offline, 5xx from a
 * proxy/restarting server, 429) would otherwise exist only in this session and be
 * gone at next launch. Queued it carries an Idempotency-Key, so the replay can
 * never produce a second row; onLanded swaps the server id onto the optimistic
 * row when it finally goes through. An expired session queues it too, and says so.
 */
export const queueMealCreate = (
  id: string,
  queueKey: string,
  path: string,
  body: FoodLogInput | ScanConfirmInput,
) =>
  registerMealCreate(
    id,
    runOrQueue<CreatedMeal>(
      path,
      body,
      (row) => swapMealItemId(id, row),
      queueKey,
      () => showToast(sessionExpiredToast()),
    ).catch((e: unknown) => {
      if (path === SCAN_CONFIRM_PATH && reviewAgain(queueKey)) {
        showToast({ message: i18n.t('preferences.food.saveFailed'), tone: 'error' });
      }
      throw e;
    }),
  );

export const logMeal = (
  slot: MealSlot,
  item: NewFoodItem,
  method: EntryMethod = 'manual',
  pending = false,
  // Which day to log against. Defaults to the day the food UI is showing, so
  // logging while browsing a past day lands on that day, not on today.
  date?: string,
): string => {
  food().followToday();
  const day = date ?? food().selectedDate;
  const queueKey = newQueueKey();
  const id = food().logMeal(slot, pending ? item : { ...item, queueKey }, method, pending, day);
  // Pending rows are scan placeholders — the scan confirm endpoint persists those
  // (and emit scan_* analytics instead of food_logged).
  if (!pending) {
    track('food_logged', { method });
    queueMealCreate(id, queueKey, FOOD_LOGS_PATH, logInputFromItem(slot, item, method, day));
  }
  return id;
};

/** Why logging `servings` of a recipe would be refused by the server's per-entry
 *  bound, or null when it would not. The server writes one row per ingredient, each
 *  no larger than the whole, so a whole within the bound keeps every row within it.
 *  A recipe carries no total weight, so quantity is not checked. */
export function recipeLogEntryLimitMessage(recipe: Recipe, servings: number): EntryLimitMessage | null {
  const scale = servings / (recipe.serving_count > 0 ? recipe.serving_count : 1);
  return entryLimitMessage({
    calories: recipe.total_calories * scale,
    protein: recipe.total_protein * scale,
    carbs: recipe.total_carbs * scale,
    fat: recipe.total_fat * scale,
    fibre: recipe.total_fibre * scale,
  });
}

/** Save a log whose body the screen built itself (quick add, label scan), then
 *  show it. Unlike logMeal it waits for the server's answer: a refusal throws and
 *  leaves no row, null means queued. The row carries the queue key either way, so
 *  a refresh keeps it until it syncs (hydrateFoodLog). With `onExpired`, a save
 *  that met an expired session is queued too, instead of refused, and it is called. */
export async function saveFoodLog(
  slot: MealSlot,
  item: NewFoodItem,
  body: FoodLogInput & { date: string },
  { onExpired }: { onExpired?: () => void } = {},
): Promise<CreatedMeal | null> {
  const queueKey = newQueueKey();
  const startedIn = queueSession();
  let localId: string | undefined;
  const row = await runOrQueue<CreatedMeal>(
    FOOD_LOGS_PATH,
    body,
    (landed) => localId && swapMealItemId(localId, landed),
    queueKey,
    onExpired,
  );
  if (queueSession() !== startedIn) return row;
  localId = food().logMeal(slot, { ...item, queueKey }, 'manual', false, body.date);
  if (row?.id) swapMealItemId(localId, row);
  return row;
}

const heldEdit = (id: string) => food().heldEdits[id];
const holdEdit = (id: string, edit: FoodLogPatch | undefined) =>
  useFoodStore.setState((s) => ({ heldEdits: { ...s.heldEdits, [id]: edit } }));

// Rows with a PATCH on the wire. An edit made meanwhile waits for its answer, which
// brings the version it has to carry. `edit` is the last one it was asked to save, for
// its owner's queue should they sign out meanwhile. A run without one was superseded
// (supersedeEditRun), so its answer is ignored.
type EditRun = { by: WriteOwner; edit?: FoodLogPatch; done: Promise<void> };
const savingEdits = new Map<string, EditRun>();

const supersedeEditRun = (id: string): void => {
  const run = savingEdits.get(id);
  if (run) run.edit = undefined;
  savingEdits.delete(id);
};

const queuedEdit = (id: string) => queuedWrites(FOOD_EDIT_PATH).find((m) => m.idempotencyKey === id);

/** Put back the held edits and deletes a restart dropped from the store. Call
 *  loadQueue first. */
export const showQueuedChanges = (): void => {
  for (const m of queuedWrites(FOOD_DELETE_PATH)) markDeleted((m.body as FoodDelete).id, true);
  for (const m of queuedWrites(FOOD_EDIT_PATH)) {
    if (!heldEdit(m.idempotencyKey)) holdEdit(m.idempotencyKey, m.body as FoodLogPatch);
  }
};

// Hydration must not wipe local rows the server can't know about yet: pending
// scan skeletons (resolvePending still needs to find them), scanned rows awaiting
// review or in a failed state (status 'ready'/'failed' — not yet confirmed to the
// server), and optimistic creates whose round-trip hasn't landed (tracked in
// mutations' pending-create map). Rows with server ids — and the mock seed, which
// is none of the above — are replaced wholesale by the fetch.
const keepAcrossHydration = (it: { id: string; pending?: boolean; status?: string }): boolean =>
  !isServerId(it.id) &&
  (it.pending === true || it.status === 'ready' || it.status === 'failed' || hasPendingCreate(it.id));

/** Merge fetched meals with local-only items, re-appended into their slot.
 *
 *  Dedupe (audit 2026-08-06): a kept local scan row and a fetched server row
 *  with the SAME scan_session_id are the same underlying food_log — pre-audit
 *  both rendered, so a refresh mid-review duplicated the review card and
 *  double-counted the estimate. The LOCAL copy wins (the poller and the
 *  save/discard handlers are keyed on its id); the server copy is dropped.
 *
 *  Totals use foodStore's countsInTotals — the old local retotal counted
 *  'ready'/'failed' rows the store's own recompute excludes, so the two
 *  disagreed about the same meal.
 */
function mergeMeals(server: StoredMeal[], prev: StoredMeal[], queued: ReadonlySet<string>): StoredMeal[] {
  // Queued when the fetch began or since. The server's copy, if it has one, may
  // predate the write (a scan still 'ready'), so the local copy wins.
  const isQueued = (it: StoredFoodItem) => it.queueKey !== undefined && queued.has(it.queueKey);
  const kept = prev
    .map((m) => ({ ...m, items: m.items.filter((it) => keepAcrossHydration(it) || isQueued(it)) }))
    .filter((m) => m.items.length > 0);
  if (kept.length === 0) return server;
  const keptIds = new Set(kept.flatMap((m) => m.items.map((it) => it.id)));
  const keptSessions = new Set(kept.flatMap((m) => m.items.flatMap((it) => it.scanSessionId ?? [])));
  return addItems(
    server
      .map((m) => ({
        ...m,
        items: m.items.filter((it) => !keptIds.has(it.id) && !(it.scanSessionId && keptSessions.has(it.scanSessionId))),
      }))
      .filter((m) => m.items.length > 0),
    kept,
  );
}

/** `base` with each extra meal's items appended to its slot, totals recounted. */
function addItems(base: StoredMeal[], extra: StoredMeal[]): StoredMeal[] {
  const total = (items: StoredFoodItem[], key: 'calories' | 'protein' | 'carbs' | 'fat') =>
    items.reduce((sum, it) => sum + (countsInTotals(it) ? it[key] : 0), 0);
  const added = base.map((m) => ({
    ...m,
    items: [...m.items, ...extra.filter((e) => e.slot === m.slot).flatMap((e) => e.items)],
  }));
  return [...added, ...extra.filter((e) => !base.some((m) => m.slot === e.slot))].map((m) => ({
    ...m,
    calories: total(m.items, 'calories'),
    protein: total(m.items, 'protein'),
    carbs: total(m.items, 'carbs'),
    fat: total(m.items, 'fat'),
  }));
}

/** The day's queued food logs and scan confirms. Call loadQueue first. */
export const queuedCreates = (day: string) =>
  queuedWrites(FOOD_LOGS_PATH, SCAN_CONFIRM_PATH).filter((m) => (m.body as FoodLogInput).date === day);

/** Put the day's queued creates into the store, each shown once (a row already
 *  there carries its queue key), and return their keys. A row rebuilt here takes
 *  its server id when its write lands. */
function showQueued(day: string): string[] {
  const queued = queuedCreates(day);
  const meals = useFoodStore.getState().byDate[day] ?? [];
  const shown = new Set(meals.flatMap((m) => m.items.map((it) => it.queueKey)));
  const missing = queued.filter((m) => !shown.has(m.idempotencyKey));
  if (missing.length > 0) {
    const rows = missing.map(logFromQueued);
    useFoodStore.getState().setDayMeals(day, addItems(meals, mealsFromLogs(rows)));
    missing.forEach((m, i) => whenLanded<CreatedMeal>(m, (row) => swapMealItemId(rows[i].id, row)));
  }
  return queued.map((m) => m.idempotencyKey);
}

/** Fetched rows as the user left them: without those deleted here, and with the edits
 *  the server does not have. Call showQueuedChanges first. */
export function withLocalChanges(rows: FoodLog[]): FoodLog[] {
  const { heldEdits, deletedIds } = useFoodStore.getState();
  return rows.filter((r) => !deletedIds[r.id]).map((r) => ({ ...r, ...heldEdits[r.id] }));
}

/** The day's rows. Read again when a save of this device landed while they were on their
 *  way: they would put the old value back, under the version that save replaced. */
async function listFoodLogs(date: string): Promise<FoodLog[]> {
  const rows = await api.foodLogs.list({ date });
  const { ownEdits } = useFoodStore.getState();
  const isReplaced = ({ id, version }: FoodLog) => version !== undefined && ownEdits[id]?.replaced.includes(version);
  return rows.some(isReplaced) ? api.foodLogs.list({ date }) : rows;
}

/** Fetch one day's food log and merge it over what the store already holds for
 *  that day. Defaults to the day the UI is showing. Note the endpoint takes ONE
 *  exact date and no range (backend/internal/food/handlers.go), so a day is the
 *  smallest unit we can ask for. */
export async function hydrateFoodLog(date?: string): Promise<void> {
  const day = date ?? useFoodStore.getState().selectedDate;
  // Not only after the fetch, so a queued row shows when it fails (offline).
  const read = Promise.all([
    listFoodLogs(day),
    loadQueue().then(() => {
      showQueuedChanges();
      return showQueued(day);
    }),
  ]);
  await storeInSession(read, ([rows, queuedBefore]) => {
    const queued = new Set([...queuedBefore, ...showQueued(day)]);
    const { byDate, setDayMeals } = useFoodStore.getState();
    setDayMeals(day, mergeMeals(mealsFromLogs(withLocalChanges(rows)), byDate[day] ?? [], queued));
  });
}
/** Exported so it can be tested directly, the same way hydrateFoodLog/hydrateGym are. */
export async function hydrateSavedFoods(): Promise<void> {
  await storeInSession(api.savedFoods.list(), (rows) =>
    useFoodStore.setState((s) => ({
      savedFoods: [...s.savedFoods.filter(keepAcrossHydration), ...rows.map(savedFoodFromApi)],
    })),
  );
}

/** Map the stored onboarding answers onto profile fields. Units are normalised
 *  server-side to cm/kg, but the row records what was sent, so convert here too
 *  rather than trusting one of the two to have done it. */
export function bodyFromOnboarding(onb: Onboarding | null): Partial<UserProfile> {
  if (!onb) return {};
  const out: Partial<UserProfile> = {};
  if (onb.weight != null) out.weightKg = onb.weight_unit === 'lb' ? onb.weight * LB_TO_KG : onb.weight;
  if (onb.height != null) out.heightCm = onb.height_unit === 'in' ? onb.height * INCH_TO_CM : onb.height;
  if (onb.age != null) out.age = onb.age;
  if (onb.sex === 'male' || onb.sex === 'female' || onb.sex === 'other') out.sex = onb.sex;
  if (onb.activity_level && ACTIVITY_LEVELS.has(onb.activity_level)) {
    out.activityLevel = onb.activity_level as UserProfile['activityLevel'];
  }
  const goal = goalTypeOf(onb.goal);
  if (goal) out.goal = goal;
  return out;
}

const ACTIVITY_LEVELS = new Set(['sedentary', 'light', 'moderate', 'very_active']);

/** The goal and activity level on the goals row. Profile edits are saved there
 *  (savePlan), so hydrateGoals applies them over the onboarding answers. */
export function planFromGoals(g: Goals | null): Partial<UserProfile> {
  if (!g) return {};
  const out: Partial<UserProfile> = {};
  const goal = goalTypeOf(g.weight_goal);
  if (goal) out.goal = goal;
  if (g.activity_level && ACTIVITY_LEVELS.has(g.activity_level)) {
    out.activityLevel = g.activity_level as UserProfile['activityLevel'];
  }
  return out;
}

/** True when the server's row already has the edit. */
const hasEdit = (row: FoodLog, edit: FoodLogPatch): boolean => {
  const saved: Record<string, unknown> = row;
  return Object.entries(edit).every(([field, value]) => saved[field] === value);
};

// All the app shows of a row, to tell this device's own save from a change made elsewhere.
const asShown = (slot: MealSlot, item: StoredFoodItem, day: string, edit?: FoodLogPatch): string => {
  const row = { ...logInputFromItem(slot, item, 'manual', day), ...edit };
  return JSON.stringify({ ...row, fibre: row.fibre || undefined });
};
const asShownFrom = (row: FoodLog): string => {
  const [{ slot, items }] = mealsFromLogs([row]);
  return asShown(slot, items[0], row.date);
};
/** What the row becomes if this edit lands: nothing is known of one not on screen. */
const withEdit = (id: string, edit: FoodLogPatch): string[] => {
  const found = findFoodItem(id);
  return found ? [asShown(found.slot, found.item, found.day, edit)] : [];
};

// A sheet opened before this device's own edit was answered is not out of date.
const afterOwnEdits = (id: string, version: string): string => {
  const own = food().ownEdits[id];
  return own?.replaced.includes(version) ? own.version : version;
};

const sendHeldEdits = async (id: string, run: EditRun) => {
  const superseded = () => !run.edit;
  const left = () => run.by.session !== queueSession();
  // Nothing held: the user deleted the food, or signed out, meanwhile.
  const over = () => superseded() || !heldEdit(id);
  for (let edit = heldEdit(id); edit; edit = heldEdit(id)) {
    const sent = queuedEdit(id)?.version ?? findFoodItem(id)?.item.version;
    let tries = [...new Set([...(queuedEdit(id)?.tries ?? []), ...withEdit(id, edit)])];
    try {
      // A queued edit can be sent before its food is on screen, so the row is read here.
      if (queuedEdit(id)?.version && !findFoodItem(id)) {
        const row = await api.foodLogs.get(id);
        if (over() || left()) return;
        tries = [...new Set([...tries, asShownFrom({ ...row, ...edit })])];
      }
      sync(rebaseQueued(id, { tries }));
      const { version } = await api.foodLogs.update(id, { ...edit, version: sent });
      if (superseded()) return;
      if (left()) {
        await discardQueued(id);
        if (run.edit && run.edit !== edit) await keepWrite(run.by, FOOD_EDIT_PATH, run.edit, id, version);
        return;
      }
      if (sent && version) food().addOwnEdit(id, sent, version);
      food().editFoodItem(id, { version });
      sync(discardQueued(id));
    } catch (e) {
      if (left()) {
        if (run.edit && isRetryable(e)) {
          await keepWrite(run.by, FOOD_EDIT_PATH, run.edit, id, sent);
          await rebaseQueued(id, { tries });
        }
        return;
      }
      if (over()) return;
      if (e instanceof ApiError && e.status === 409) {
        // Only a queued edit can be refused for its own earlier try, its answer lost.
        const row = queuedEdit(id) && (await api.foodLogs.get(id));
        if (over() || left()) return;
        const saved = row !== undefined && hasEdit(row, edit) && heldEdit(id) === edit;
        const ownVersion = row && tries.includes(asShownFrom(row)) ? row.version : undefined;
        if (ownVersion) {
          if (sent) food().addOwnEdit(id, sent, ownVersion);
          food().editFoodItem(id, { version: ownVersion });
        }
        if (ownVersion && !saved) {
          sync(rebaseQueued(id, { version: ownVersion, tries: [] }));
          continue;
        }
        sync(discardQueued(id));
        if (saved) holdEdit(id, undefined);
        else showToast({ message: i18n.t('preferences.food.saveFailed'), tone: 'error' });
        sync(hydrateFoodLog(findFoodItem(id)?.day));
        return;
      }
      if (e instanceof ApiError && e.status === 404) {
        sync(discardQueued(id));
        food().deleteFoodItem(id);
        showToast({ message: i18n.t('food.noLongerInLogMessage'), tone: 'error' });
        return;
      }
      if (isRetryable(e) && !queuedEdit(id)) {
        await keepWrite(run.by, FOOD_EDIT_PATH, heldEdit(id) ?? edit, id, sent);
        await rebaseQueued(id, { tries });
      }
      if (queuedEdit(id)) throw e;
      devWarn('[data] background sync failed:', e);
    }
    if (heldEdit(id) === edit) holdEdit(id, undefined);
  }
};

/** Save an edit to a server row, with any edit of it still held. One the server
 *  refuses because the row has changed (409) stays held and on screen over the
 *  refetched row, until the user saves again, unless what changed it is an earlier try
 *  whose answer was lost: then it is sent again on the version that try gave the row.
 *  One for a food the server no longer
 *  has (404) is dropped with its row. One worth another try (isRetryable)
 *  is queued, and stays held until the queue has sent it. */
const saveFoodEdit = (id: string, changes: FoodLogPatch): Promise<void> => {
  // A queued edit read late may have fields the held one does not.
  const queued = queuedEdit(id)?.body as FoodLogPatch | undefined;
  holdEdit(id, { ...queued, ...heldEdit(id), ...changes });
  sync(amendQueued(id, changes));
  const current = savingEdits.get(id);
  if (current && current.by.session === queueSession()) {
    current.edit = heldEdit(id);
    return current.done;
  }
  const run: EditRun = { by: beginWrite(), edit: heldEdit(id), done: Promise.resolve() };
  savingEdits.set(id, run);
  run.done = sendHeldEdits(id, run).finally(() => {
    if (savingEdits.get(id) === run) savingEdits.delete(id);
  });
  return run.done;
};

onReplay(FOOD_EDIT_PATH, (m) => saveFoodEdit(m.idempotencyKey, m.body as FoodLogPatch), { independent: true });

/** A write that carries the whole row replaces the edits made before it: drop the
 *  held ones, and ignore a late answer, whose version or refusal is out of date. */
export const supersedeFoodEdits = (id: string): void => {
  supersedeEditRun(id);
  holdEdit(id, undefined);
  sync(discardQueued(id));
};

/** `slot` moves the row to another meal (V6) — in the same PATCH as the edit.
 *  `openedVersion` is the row's version when the sheet was opened: a refetch since
 *  may have brought a change the sheet never showed, so the save carries this one. */
export const editFoodItem = (id: string, patch: Partial<NewFoodItem>, slot?: MealSlot, openedVersion?: string) => {
  const itemId = currentMealId(id);
  const changes = logPatchFromItem({ ...patch, slot });
  food().editFoodItem(itemId, openedVersion ? { ...patch, version: afterOwnEdits(itemId, openedVersion) } : patch);
  if (slot) food().moveFoodItem(itemId, slot);
  withServerId(
    pendingMealCreates,
    itemId,
    (serverId) => saveFoodEdit(serverId, changes),
    undefined,
    (serverId, by) => keepWrite(by, FOOD_EDIT_PATH, changes, serverId),
  );
  withQueueKey(itemId, (queueKey) => amendQueued(queueKey, changes));
};

const markDeleted = (id: string, deleted: boolean) =>
  useFoodStore.setState((s) => ({ deletedIds: { ...s.deletedIds, [id]: deleted } }));

/** Delete a row on the server through `remove`. A 404 means it is already gone, which
 *  counts as deleted; every other failure is thrown for the caller to keep or refuse. */
const sendDelete = async (remove: (id: string) => Promise<unknown>, id: string): Promise<void> => {
  try {
    await remove(id);
  } catch (e) {
    if (!(e instanceof ApiError && e.status === 404)) throw e;
  }
};

/** Delete a server row, once. One worth another try (isRetryable) is queued, and stays
 *  out of the log; one the server refuses comes back on the next refresh. */
const deleteServerFood = async (id: string, day?: string): Promise<void> => {
  if (food().deletedIds[id]) return;
  supersedeEditRun(id);
  markDeleted(id, true);
  const by = beginWrite();
  const body: FoodDelete = { id, day };
  try {
    await sendDelete(api.foodLogs.delete, id);
  } catch (e) {
    if (by.session !== queueSession()) {
      if (isRetryable(e)) await keepWrite(by, FOOD_DELETE_PATH, body);
      return;
    }
    if (!isRetryable(e)) {
      markDeleted(id, false);
      throw e;
    }
    await enqueue(FOOD_DELETE_PATH, body);
  }
};

onReplay(FOOD_DELETE_PATH, (m) => sendDelete(api.foodLogs.delete, (m.body as FoodDelete).id), { independent: true });

export const deleteFoodItem = (id: string) => {
  const itemId = currentMealId(id);
  const found = findFoodItem(itemId);
  stopPoller(itemId);
  if (found) reportRemovedScan(itemId, found.item);
  // Still queued: take the write back, or the next refresh shows it again. Before
  // the row goes, since the row holds the key.
  withQueueKey(itemId, discardQueued);
  sync(discardQueued(itemId));
  food().deleteFoodItem(itemId);
  withServerId(
    pendingMealCreates,
    itemId,
    (serverId) => {
      food().deleteFoodItem(serverId); // a refresh may have brought it in before the answer
      return deleteServerFood(serverId, found?.day);
    },
    found?.item.serverLogId,
    (serverId, by) => keepWrite(by, FOOD_DELETE_PATH, { id: serverId, day: found?.day }),
  );
};

// --- Saved foods ---
// Kept for the connection to come back, as a logged meal is: a create is queued under
// its key, and a delete is queued once the row has a server id.
const SAVED_FOODS_PATH = '/api/food/saved';
const SAVED_DELETE_PATH = `${SAVED_FOODS_PATH}#delete`;
/** The create's queue key of each dish saved on this device, by local id. */
const savedQueueKeys = new Map<string, string>();

export const saveFood = (f: Omit<SavedFood, 'id'>) => {
  const id = food().saveFood(f);
  const key = newQueueKey();
  savedQueueKeys.set(id, key);
  const swap = (row: { id: string }) => swapSavedId(id, row.id);
  trackCreate(
    pendingSavedCreates,
    id,
    runOrQueue(SAVED_FOODS_PATH, savedInputFromApp(f), swap, key, () => showToast(sessionExpiredToast())).then((row) => {
      if (!row) return null;
      swap(row);
      return row.id;
    }),
  );
};

onReplay(SAVED_DELETE_PATH, (m) => sendDelete(api.savedFoods.delete, (m.body as { id: string }).id), { independent: true });

/** Delete a saved dish on the server. One worth another try (isRetryable) is kept; one
 *  the server refuses puts `dish` back, and a toast says so, rather than letting the next
 *  refresh bring it back unannounced. */
const deleteServerSaved = (dish: SavedFood | undefined) => async (id: string): Promise<void> => {
  const by = beginWrite();
  try {
    await sendDelete(api.savedFoods.delete, id);
  } catch (e) {
    if (isRetryable(e)) return keepWrite(by, SAVED_DELETE_PATH, { id });
    if (!dish || by.session !== queueSession()) return;
    useFoodStore.setState((s) => ({ savedFoods: [{ ...dish, id }, ...s.savedFoods.filter((f) => f.id !== id)] }));
    showToast({ message: i18n.t('preferences.food.saveFailed'), tone: 'error' });
  }
};

const SAVED_EDIT_PATH = `${SAVED_FOODS_PATH}#edit`;
type SavedEdit = { id: string; input: SavedFoodInput };
onReplay(SAVED_EDIT_PATH, (m) => {
  const { id, input } = m.body as SavedEdit;
  return api.savedFoods.update(id, input);
});

/** Rewrite a saved dish. A dish on the server is sent as a PUT, keyed by its id so a
 *  newer edit takes the place of one still queued; a dish whose create is still queued
 *  takes the edit into that create. Kept on 5xx, 429, 408, timeout, lost connection
 *  and 401, like a logged meal. The store changes once it is saved or kept; a refusal
 *  throws and changes nothing, and so does a session that ended meanwhile. */
export async function editSavedFood(id: string, patch: Partial<SavedFood>): Promise<void> {
  const startedIn = queueSession();
  const landedId = await pendingSavedCreates.get(id);
  const rowId = landedId ?? id;
  const current = food().savedFoods.find((f) => f.id === rowId);
  if (!current || queueSession() !== startedIn) return;
  const { id: _id, ...dish } = { ...current, ...patch };
  const input = savedInputFromApp(dish);
  if (isServerId(rowId)) {
    await discardQueued(rowId);
    await runOrQueue(SAVED_EDIT_PATH, { id: rowId, input } satisfies SavedEdit, undefined, rowId, () => showToast(sessionExpiredToast()));
  } else {
    const key = savedQueueKeys.get(id);
    if (key) await amendQueued(key, input);
  }
  if (queueSession() !== startedIn) return;
  food().editSavedFood(rowId, patch);
}

export const unsaveFood = (id: string) => {
  const dish = food().savedFoods.find((f) => f.id === id);
  food().unsaveFood(id);
  // Still queued: take the create back once its first try is decided.
  const key = savedQueueKeys.get(id);
  if (key) sync((pendingSavedCreates.get(id) ?? Promise.resolve()).then(() => discardQueued(key)));
  withServerId(pendingSavedCreates, id, deleteServerSaved(dish));
};

// --- Gym ---
export const GYM_SESSIONS_PATH = '/api/gym/sessions';

/** The rest of a logged workout: the exercises to attach and the adherence rate.
 *  Given → the session is logged as create → exercises → complete, one unit. */
export type GymWorkout = { name?: string; exercises?: GymExerciseInput[]; completionRate?: number };

export const logGymSession = (
  session?: Parameters<ReturnType<typeof useGymStore.getState>['logGymSession']>[0],
  workout?: GymWorkout,
) => {
  // The dashboard quick-log is a once-a-day toggle: if today is already
  // logged the store would no-op, so skip the server round-trip too rather
  // than create a duplicate row. A FULL workout (workout given — the user just
  // finished a scheduled session) always writes: silently discarding the
  // exercises someone just performed is worse than a second session row.
  const alreadyLogged = currentStreak(gym().streak).gymLoggedToday;
  if (!workout && alreadyLogged) return;
  // The store counts a day once, so a second workout only adds its own row.
  if (alreadyLogged) useGymStore.setState((s) => ({ sessions: [newTodaySession(session), ...s.sessions] }));
  else gym().logGymSession(session);
  const localId = gym().sessions[0].id;
  recordFeatureUse('gym_session');
  // GymSessionInput has no effort/energy field (backend session row is
  // date/name/notes/duration only) — both stay device-local on the store session.
  // The whole create → exercises → complete sequence goes through the offline
  // queue as ONE unit with one idempotency key: offline it is replayed in order
  // on reconnect, and a replay can never produce a second session; onLanded swaps
  // the server id onto the optimistic row when a queued create finally lands.
  const body = { date: todayISO(), name: workout?.name, duration_minutes: session?.durationMin ?? undefined, notes: session?.notes };
  registerGymSessionCreate(
    localId,
    body,
    runOrQueueSequence<{ id: string }>(
      GYM_SESSIONS_PATH,
      body,
      workout
        ? [
            ...(workout.exercises ?? []).map((e) => ({ path: '/api/gym/sessions/{id}/exercises', body: e })),
            { path: '/api/gym/sessions/{id}/complete', body: { completion_rate: workout.completionRate } },
          ]
        : [],
      (row) => swapGymSessionId(localId, row.id),
      localId,
    ),
  );
};

// A day of the weekly plan is a PUT, so it goes through its own sender. Keyed by account
// and day: a newer choice for the day takes the place of one still queued, which would
// otherwise land after it and undo it.
const SCHEDULE_DAY_PATH = '/api/gym/schedule#day';
type ScheduleDayWrite = { day: number; templateId: string | null };
onReplay(SCHEDULE_DAY_PATH, (m) => {
  const { day, templateId } = m.body as ScheduleDayWrite;
  return api.gym.setScheduleDay(day, templateId);
});

/** Save one day of the weekly plan. Resolves null when it is queued (offline, server
 *  down, or an expired session, which calls `onExpired`); a refusal throws. */
export async function saveScheduleDay(day: number, templateId: string | null, onExpired: () => void): Promise<WeeklySchedule | null> {
  const key = `schedule-${queueAccount()}-${day}`;
  await discardQueued(key);
  return runOrQueue<WeeklySchedule>(SCHEDULE_DAY_PATH, { day, templateId } satisfies ScheduleDayWrite, undefined, key, onExpired);
}

// Spent only once the server has frozen the day: it refuses a covered day or a broken
// streak, and nothing rebuilds a frozen day from the server. Rejects when refused.
export const applyFreeze = async () => {
  if (gym().streak.freezesAvailable <= 0) return;
  const by = queueSession();
  const row = await api.gym.freeze();
  if (queueSession() !== by) return;
  // The server picks the day; a reply that crosses midnight must not move it.
  gym().applyFreeze(row?.last_freeze_date ?? undefined);
  recordFeatureUse('streaks');
};


/**
 * Change the goal or activity level from Profile. Not optimistic: the targets
 * are recomputed with deriveGoals from the server's body metrics, saved with
 * PUT /api/goals, and the stores change only once that succeeds, so a failure
 * leaves the old plan in place and the caller shows the error. Resolves false,
 * with no store change and no error, when the account changed while it ran:
 * the result belongs to an account no longer here, so nothing is shown.
 */
export async function savePlan(patch: { goal?: PlanGoal; activityLevel?: ActivityLevel }): Promise<boolean> {
  const startedIn = queueSession();
  const left = () => queueSession() !== startedIn;
  try {
    // Only the body metrics come from onboarding; the goal and activity level in
    // the store are the stored plan, which a change to the other row must keep.
    const { goal: _goal, activityLevel: _activityLevel, ...metrics } = bodyFromOnboarding(await api.onboarding.get());
    if (left()) return false;
    const profile = { ...useUserStore.getState().profile, ...metrics };
    if (patch.goal) profile.goal = goalTypeOf(patch.goal) ?? profile.goal;
    if (patch.activityLevel) profile.activityLevel = patch.activityLevel;
    const targets = deriveGoals(profile);
    // No measurements, no targets: nothing is saved from blanks.
    if (!targets) throw new Error('missing measurements');
    const saved = await api.goals.put({
      calorie_target: targets.calories,
      protein_target: targets.protein,
      carb_target: targets.carbs,
      fat_target: targets.fat,
      fibre_target: targets.fibre,
      weight_goal: goalForDerivation(profile.goal),
      activity_level: profile.activityLevel,
      source: 'onboarding',
    });
    if (left()) return false;
    useUserStore.getState().setProfile({ goal: profile.goal, activityLevel: profile.activityLevel });
    useSettingsStore.getState().setServerGoals(goalsFromApi(saved));
    recordFeatureUse('goals');
    return true;
  } catch (e) {
    if (left()) return false;
    throw e;
  }
}

/**
 * Save diet or cuisine from Profile with PATCH /api/onboarding/preferences,
 * which writes only that row. Not optimistic: the store changes once the save
 * succeeds, so a failure keeps the stored values and the caller shows it.
 * Like savePlan, it resolves false with no store change and no error when the
 * account changed while it ran.
 */
export async function saveFoodPreferences(patch: { cuisines?: CuisineType[]; dietary?: DietaryRequirement[] }): Promise<boolean> {
  const startedIn = queueSession();
  const left = () => queueSession() !== startedIn;
  try {
    const saved = await api.onboarding.preferences.update({ cuisines: patch.cuisines, dietary_requirements: patch.dietary });
    if (left()) return false;
    useUserStore.getState().setProfile({ cuisines: saved.cuisines, restrictions: saved.dietary_requirements });
    return true;
  } catch (e) {
    if (left()) return false;
    throw e;
  }
}
