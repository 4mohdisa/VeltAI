// Mappers between API snake_case rows (@/lib/api) and the app's camelCase
// store types. Small, pure, and colocated with the data seam.
import type {
  FoodLog,
  FoodLogInput,
  FoodSearchResult,
  Goals,
  GymSession as ApiGymSession,
  GymSessionInput,
  GymStreak,
  SavedFood as ApiSavedFood,
  SavedFoodInput,
  ScanConfirmInput,
  SubscriptionStatus,
} from '@/lib/api';
import type { NewFoodItem, StoredFoodItem, StoredMeal } from './foodStore';
import type { StoredGymSession, Streak } from './gymStore';
import type { EntryMethod, FoodResult, MealSlot, SavedFood } from '@/lib/mock/data';
import type { BarcodeProduct, FoodPer100 } from '@/lib/food/barcode';
import type { QueuedMutation } from '@/lib/offline/queue';
import type { MacroGoals, ServerEntitlement } from '@/lib/settings/store';
import { formatRelativeDate } from '@/lib/formatting';

export const todayISO = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** True for server-generated UUIDs (vs local `it_…`/`s1` mock ids) — used to
 *  skip background API calls that could never address a real row. */
export const isServerId = (id: string): boolean => /^[0-9a-f]{8}-[0-9a-f]{4}-/.test(id);

// --- Food logs ----------------------------------------------------------------

export const SLOTS: MealSlot[] = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

export const slotOf = (mealType: string | null): MealSlot =>
  SLOTS.find((s) => s.toLowerCase() === mealType?.toLowerCase()) ?? 'Snacks';

const methodOf = (source: string | null): EntryMethod => {
  if (source === 'scan' || source === 'photo') return 'photo';
  if (source === 'voice') return 'voice';
  if (source === 'barcode') return 'barcode';
  return 'manual';
};

const hhmm = (iso: string): string => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/** Group flat food_logs rows into the store's per-slot meals. Item ids are the
 *  server row ids, so subsequent edit/delete mutations address the real rows. */
export function mealsFromLogs(rows: (FoodLog & { queueKey?: string })[]): StoredMeal[] {
  const bySlot = new Map<MealSlot, typeof rows>();
  for (const row of rows) {
    const slot = slotOf(row.meal_type);
    bySlot.set(slot, [...(bySlot.get(slot) ?? []), row]);
  }
  const meals: StoredMeal[] = [];
  for (const slot of SLOTS) {
    const group = bySlot.get(slot);
    if (!group) continue;
    // `status` MUST survive this mapping. foodStore.recompute excludes
    // 'analyzing'/'ready'/'failed' rows from meal totals because they are not
    // logged food yet — but dropping the field here meant every hydrated row
    // looked confirmed, so a scan still under review counted toward the day the
    // moment the log refreshed. Undefined (a non-scan row) stays undefined and
    // counts, which is what a manual entry should do.
    // A hydrated scan row must keep its scan IDENTITY, not just its status.
    // Dropping scan_session_id here meant a 'ready' row re-read after refresh
    // confirmed via the INSERT branch (a second food_logs row — the
    // double-count back from the dead) and could never be discarded server-side
    // (audit 2026-08-06). serverLogId is the row's own id; the confidence
    // fields keep the review card's band and "Why?" panel real after refresh.
    const items: StoredFoodItem[] = group.map((r) => {
      const sr = r.scan_results;
      const score = sr?.confidence?.score;
      return {
        id: r.id,
        name: r.food_name,
        quantityG: r.quantity ?? 0,
        calories: r.calories,
        protein: r.protein,
        carbs: r.carbs,
        fat: r.fat,
        // The column is a plain number, so a stored 0 cannot be told apart from
        // "never recorded". Only a positive value is treated as known; the
        // consequence (a genuine 0 g food reads as unknown) is the conservative
        // direction, and is logged in DECISIONS.md.
        ...(r.fibre > 0 ? { fibre: r.fibre } : {}),
        ...(r.queueKey ? { queueKey: r.queueKey } : {}),
        ...(r.version ? { version: r.version } : {}),
        ...(r.status ? { status: r.status as StoredFoodItem['status'] } : {}),
        ...(sr?.scan_session_id
          ? {
              scanSessionId: sr.scan_session_id,
              ...(r.queueKey ? {} : { serverLogId: r.id }),
              estimatedWeightG: r.quantity ?? 0,
              ...(typeof score === 'number' ? { confidence: score / 100 } : {}),
              ...(sr.confidence?.label ? { confidenceLabel: sr.confidence.label } : {}),
              ...(sr.confidence?.factors ? { confidenceFactors: sr.confidence.factors } : {}),
              ...(sr.needs_user_confirmation ? { needsConfirmation: true } : {}),
              ...(sr.reconciliation_note ? { reconciliationNote: sr.reconciliation_note } : {}),
            }
          : {}),
      };
    });
    meals.push({
      id: `srv_${slot}`,
      slot,
      time: hhmm(group[0].created_at),
      method: methodOf(group[0].source),
      calories: items.reduce((a, it) => a + it.calories, 0),
      protein: items.reduce((a, it) => a + it.protein, 0),
      carbs: items.reduce((a, it) => a + it.carbs, 0),
      fat: items.reduce((a, it) => a + it.fat, 0),
      items,
    });
  }
  return meals;
}

/** A queued food log or scan confirm as the row it will become, so mealsFromLogs
 *  can show it before the server has it. */
export function logFromQueued(m: QueuedMutation): FoodLog & { queueKey: string } {
  const body = m.body as FoodLogInput & ScanConfirmInput;
  return {
    id: `queued_${m.idempotencyKey}`,
    queueKey: m.idempotencyKey,
    user_id: '',
    date: body.date ?? '',
    meal_type: body.meal_type ?? null,
    food_name: body.food_name,
    brand: body.brand ?? null,
    barcode: body.barcode ?? null,
    quantity: body.quantity ?? null,
    unit: body.unit ?? null,
    calories: body.calories ?? 0,
    protein: body.protein ?? 0,
    carbs: body.carbs ?? 0,
    fat: body.fat ?? 0,
    fibre: body.fibre ?? 0,
    source: body.source ?? (body.scan_session_id ? 'scan' : null),
    ...(body.scan_session_id ? { scan_results: { scan_session_id: body.scan_session_id } } : {}),
    created_at: new Date(m.createdAt).toISOString(),
  };
}

export function logInputFromItem(
  slot: MealSlot,
  item: { name: string; quantityG: number; calories: number; protein: number; carbs: number; fat: number; fibre?: number },
  method: EntryMethod,
  // The day this row belongs to. REQUIRED since architecture item 3: it used to
  // be an implicit todayISO(), which meant a write queued while offline replayed
  // with the date of the REPLAY rather than the date it was logged on.
  date: string,
): FoodLogInput {
  return {
    date,
    meal_type: slot,
    food_name: item.name,
    quantity: item.quantityG,
    unit: 'g',
    calories: item.calories,
    protein: item.protein,
    carbs: item.carbs,
    fat: item.fat,
    // Omitted when unknown: food_logs.fibre is a plain number server-side, so a
    // sent 0 would be indistinguishable from a measured 0.
    fibre: item.fibre,
    source: method,
  };
}

/** Holds only the fields the patch changes. */
export function logPatchFromItem(patch: {
  name?: string;
  quantityG?: number;
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  fibre?: number;
  /** A move to another meal (V6). Absent = the row stays where it is. */
  slot?: MealSlot;
}): Partial<FoodLogInput> {
  const fields: Partial<FoodLogInput> = {
    meal_type: patch.slot,
    food_name: patch.name,
    quantity: patch.quantityG,
    calories: patch.calories,
    protein: patch.protein,
    carbs: patch.carbs,
    fat: patch.fat,
    fibre: patch.fibre,
  };
  return Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));
}

// --- Goals ----------------------------------------------------------------------

/** Maps a server goals row onto the app's MacroGoals shape. Null when any of
 *  the four core targets is unset — a partial row isn't enough to stand in for
 *  the derived recommendation; filling the gap with 0 would show a fabricated
 *  target for whatever field is missing. Fibre alone defaults to 0, same as a
 *  logged item's fibre (mealsFromLogs): the column can't tell "0" from "never
 *  recorded" either way. */
export function goalsFromApi(g: Goals): MacroGoals | null {
  if (g.calorie_target == null || g.protein_target == null || g.carb_target == null || g.fat_target == null) {
    return null;
  }
  return {
    calories: g.calorie_target,
    protein: g.protein_target,
    carbs: g.carb_target,
    fat: g.fat_target,
    fibre: g.fibre_target ?? 0,
  };
}

// --- Saved foods ----------------------------------------------------------------

export const savedFoodFromApi = (r: ApiSavedFood): SavedFood => ({
  id: r.id,
  name: r.food_name,
  brand: r.brand ?? undefined,
  servingG: r.serving_size ?? 0,
  calories: r.calories,
  protein: r.protein,
  carbs: r.carbs,
  fat: r.fat,
  // A plain-number column, so only a positive value is known, as on a log row.
  ...(r.fibre > 0 ? { fibre: r.fibre } : {}),
});

export const savedInputFromApp = (f: Omit<SavedFood, 'id'>): SavedFoodInput => ({
  food_name: f.name,
  brand: f.brand,
  calories: f.calories,
  protein: f.protein,
  carbs: f.carbs,
  fat: f.fat,
  ...(f.fibre != null ? { fibre: f.fibre } : {}),
  serving_size: f.servingG,
  serving_unit: 'g',
});

/** One serving of a saved dish as a food item: what + Add logs and the detail sheet edits. */
export const foodItemFromSaved = (f: SavedFood): NewFoodItem => ({
  name: f.name,
  quantityG: f.servingG,
  calories: f.calories,
  protein: f.protein,
  carbs: f.carbs,
  fat: f.fat,
  ...(f.fibre != null && f.fibre > 0 ? { fibre: f.fibre } : {}),
});

// --- Gym ------------------------------------------------------------------------

export const sessionsFromApi = (rows: ApiGymSession[]): StoredGymSession[] =>
  rows.map((r) => ({
    id: r.id,
    date: formatRelativeDate(new Date(`${r.date}T00:00:00`)),
    day: r.date,
    durationMin: r.duration_minutes ?? null,
    // Effort has no server column, so a hydrated row genuinely does not know it.
    // It used to read 0, which the history list rendered as "effort 0/10".
    effort: null,
    notes: r.notes ?? undefined,
  }));

/** A queued gym session create as the row it will become, so sessionsFromApi can
 *  show it before the server has it. Its key is the local row's id. */
export function sessionFromQueued(m: QueuedMutation): ApiGymSession {
  const body = m.body as GymSessionInput;
  return {
    id: m.serverId || m.idempotencyKey,
    user_id: '',
    date: body.date,
    name: body.name ?? null,
    notes: body.notes ?? null,
    duration_minutes: body.duration_minutes ?? null,
    created_at: new Date(m.createdAt).toISOString(),
  };
}

export const streakFromApi = (row: GymStreak): Streak => ({
  current: row.current_streak,
  longest: row.longest_streak,
  // The server counts distinct session dates over all of the user's sessions,
  // so the "Total" tile no longer depends on how many sessions the app fetched.
  totalGymDays: row.total_days,
  freezesAvailable: row.freeze_used ? 0 : 1, // one freeze per streak (backend semantics)
  // A freeze moves last_gym_date to the day it covers, and training that day clears
  // last_freeze_date (backend bumpStreak), so a day still frozen was not trained.
  gymLoggedToday: row.last_gym_date === todayISO() && row.last_freeze_date !== row.last_gym_date,
  lastGymDate: row.last_gym_date,
  freezeDate: row.last_freeze_date ?? null,
});

// --- Barcode / search --------------------------------------------------------------

/** A search or barcode row's figures, null where the source has none. */
const per100FromApi = (r: FoodSearchResult): FoodPer100 => {
  const known = (key: keyof FoodPer100): number | null => (r.missing?.includes(key) ? null : r[key]);
  return { calories: known('calories'), protein: known('protein'), carbs: known('carbs'), fat: known('fat') };
};

/** A search hit from the API, with the figures its source does not have. */
export type FoodSearchHit = FoodResult & { per100?: FoodPer100 };

export const foodResultFromApi = (r: FoodSearchResult): FoodSearchHit => ({
  name: r.food_name,
  brand: r.brand || undefined,
  kcalPer100: r.calories,
  protein: r.protein,
  carbs: r.carbs,
  fat: r.fat,
  fibre: r.fibre,
  per100: per100FromApi(r),
});

/** Search results are normalized per-100g server-side ('' / 0 = unknown). */
export const barcodeProductFromApi = (r: FoodSearchResult): BarcodeProduct => ({
  name: r.food_name,
  brand: r.brand || undefined,
  kcalPer100: r.calories,
  proteinPer100: r.protein,
  carbsPer100: r.carbs,
  fatPer100: r.fat,
  fibrePer100: r.fibre,
  per100: per100FromApi(r),
  servingOptions:
    r.serving_size > 0
      ? [r.serving_size, 100, 150, 200].filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b)
      : [100, 150, 200],
});

// --- Subscription -------------------------------------------------------------------

type AppSubscription = {
  plan: string;
  price: number;
  status: 'trial' | 'active' | 'expired';
  trialStart: Date;
  trialEnd: Date;
  renewsOn: Date;
};

/** Map the backend status onto the app's subscription shape, keeping the mock's
 *  display fields (plan name/price) which the backend doesn't own. Returns null
 *  for 'none' — the caller keeps the mock (demo) subscription. */
export function subscriptionFromApi(s: SubscriptionStatus, mock: AppSubscription): AppSubscription | null {
  if (s.status === 'none') return null;
  const expires = s.expires_at ? new Date(s.expires_at) : mock.renewsOn;
  return {
    ...mock,
    status: s.status === 'trialing' ? 'trial' : s.is_active ? 'active' : 'expired',
    trialEnd: expires,
    renewsOn: expires,
  };
}

/** The server's own view of entitlement — what the RevenueCat webhook has
 *  recorded, corrected for refunds/chargebacks the on-device SDK cache may not
 *  know about yet. Null for 'none' (no row recorded server-side, e.g. before
 *  the webhook lands): the caller keeps whatever RevenueCat already reports
 *  rather than treating "nothing recorded yet" as "definitely not active". */
export function entitlementFromApi(s: SubscriptionStatus): ServerEntitlement {
  if (s.status === 'none') return null;
  return { isActive: s.is_active, status: s.status };
}
