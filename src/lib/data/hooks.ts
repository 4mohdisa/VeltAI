// Data-access hooks — the ONE seam between screens and data. Reads are reactive
// (zustand stores as the cache); on mount each wired hook attempts the real API
// fetch and hydrates its store on success. On failure (backend down / not signed
// in) the store keeps whatever it already holds — no crash — and the hook reports
// a real `error`, so a screen can label that data as not current instead of
// passing it off as fresh. Writes are imperative mutation functions (./mutations + ./scan)
// that update the store optimistically and fire the API call in the background.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';

import { api, ApiError, type FoodLog, type FoodLogInput, type Goals, type Onboarding } from '@/lib/api';
import { goalTypeOf } from '@/lib/goals/derive';
import {
  entitlementFromApi,
  foodResultFromApi,
  goalsFromApi,
  isServerId,
  logFromQueued,
  mealsFromLogs,
  savedFoodFromApi,
  sessionsFromApi,
  streakFromApi,
  todayISO,
  type FoodSearchHit,
} from './mappers';
import { addDays, isoDate } from './foodDays';
import { storeInSession } from './session';
import {
  FOOD_LOGS_PATH,
  gymSessionQueuedFor,
  hasPendingCreate,
  SCAN_CONFIRM_PATH,
  showQueuedChanges,
  showQueuedGymSessions,
  swapMealItemId,
  unsyncedGymSessionCreates,
  type CreatedMeal,
} from './mutations';
import { fibreTotal } from './summaryCards';
import { countsInTotals, useFoodStore, type StoredFoodItem, type StoredMeal } from './foodStore';
import { countToday, useGymStore, type LoggedDay, type Streak } from './gymStore';
import { useUserStore, type UserProfile } from './userStore';
import { useEffectiveGoals, useSettingsStore, type MacroGoals, type ServerEntitlement } from '@/lib/settings/store';
import { loadQueue, pendingCount, queueAccount, queuedWrites, subscribe, whenLanded } from '@/lib/offline/queue';
import { devWarn, isDevBuild } from '@/lib/env';
import { formatRelativeDate } from '@/lib/formatting';
import {
  foodCatalog,
  mockPlan,
  mockPlanReason,
  type FoodResult,
  type GymSession,
  type MacroKey,
} from '@/lib/mock/data';
import { INCH_TO_CM, LB_TO_KG } from '@/lib/units/conversions';

export { storeInSession };

export type Async<T> = { data: T; isLoading: boolean; error: Error | null; refetch: () => void };

/** Real-fetch shim — on mount, attempt the API and hydrate the store.
 *
 *  A failure used to be INVISIBLE: `error` stayed null by design and the screen
 *  silently kept whatever the store already held — the mock seed in dev, stale or
 *  empty values in release — so "we could not reach the server" looked exactly
 *  like "here is your data". Callers now receive the real Error and say so in
 *  their own words; nothing here invents a reason, because the fetch layer
 *  supplies none the user could act on.
 *
 *  The store is still hydrated-on-success and left alone on failure, so a screen
 *  that wants to keep showing what the device already has (the offline
 *  experience) still can — it just has to label it rather than pass it off as
 *  current.
 */
function useHydration(hydrate: () => Promise<void>): { isLoading: boolean; error: Error | null; refetch: () => void } {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  // A new hydrate (the Food tab switching day) is a new read: report loading
  // again, or the screen shows "no meals" for a day it has not fetched yet.
  // Adjusted during render, React's pattern for state that follows a prop.
  const [readFor, setReadFor] = useState(() => hydrate);
  if (readFor !== hydrate) {
    setReadFor(() => hydrate);
    setIsLoading(true);
  }
  // Another account is a new read too, and the last one's error goes. By account, not
  // session: the sign-out purge changes the session while the token still works, and a
  // read then would put what it cleared back into the stores.
  const account = useSyncExternalStore(subscribe, queueAccount);
  const [readAs, setReadAs] = useState(account);
  if (readAs !== account) {
    setReadAs(account);
    setIsLoading(true);
    setError(null);
  }
  // `alive` is read at settle time so an unmounted screen never sets state.
  const run = useCallback(
    (alive: () => boolean) =>
      hydrate()
        .then(() => {
          if (alive()) setError(null); // a later success clears an earlier failure
        })
        .catch((e: unknown) => {
          devWarn('[data] API unreachable, keeping local data:', e);
          // Never rendered — screens write their own copy. It exists so the
          // caller can tell "failed" from "fine", which is the whole point.
          if (alive()) setError(e instanceof Error ? e : new Error('hydration failed'));
        })
        .finally(() => {
          if (alive()) setIsLoading(false);
        }),
    [hydrate],
  );
  const refetch = useCallback(() => {
    setIsLoading(true);
    const startedAs = queueAccount();
    void run(() => queueAccount() === startedAs);
  }, [run]);
  useEffect(() => {
    let alive = true;
    void run(() => alive);
    return () => {
      alive = false;
    };
  }, [run, account]);
  return { isLoading, error, refetch };
}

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
const queuedCreates = (day: string) =>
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
function withLocalChanges(rows: FoodLog[]): FoodLog[] {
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

// Module-level hydrators (stable identities for useHydration's deps).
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
/** Newest sessions the Gym store holds. Older history stays on the server; the
 *  month calendar and date-range views fetch their own windows. */
export const GYM_SESSION_HYDRATE_LIMIT = 200;

export async function hydrateGym(): Promise<void> {
  // Sessions and streak hydrate together. The Gym month calendar reads its own
  // month of sessions (useGymMonth), so nothing calendar-shaped is stored here.
  await loadQueue();
  // Before the fetch, so a queued workout shows when it fails (offline).
  showQueuedGymSessions();
  const unsyncedBefore = unsyncedGymSessionCreates();
  const read = Promise.all([api.gym.listSessions({ limit: GYM_SESSION_HYDRATE_LIMIT }), api.gym.streak()]);
  await storeInSession(read, ([rows, streakRow]) => {
    // Unsynced when the fetch began or since: the answer may predate the write.
    const dates = new Map([...unsyncedBefore, ...unsyncedGymSessionCreates()].map((c) => [c.rowId, c.body.date]));
    const unsynced = useGymStore.getState().sessions.filter((x) => dates.has(x.id));
    const today = todayISO();
    // The queue also covers a workout whose create landed but not its exercises.
    const unsyncedToday = unsynced.some((x) => dates.get(x.id) === today) || gymSessionQueuedFor(today);
    const serverIds = new Set(rows.map((r) => r.id));
    const streak = streakFromApi(streakRow);
    useGymStore.setState({
      sessions: [
        ...unsynced
          .filter((x) => !serverIds.has(x.id))
          .map((x) => ({ ...x, date: formatRelativeDate(new Date(`${dates.get(x.id)}T00:00:00`)) })),
        ...sessionsFromApi(rows),
      ],
      streak: unsyncedToday ? countToday(streak) : streak,
    });
  });
}

// --- Food log ---------------------------------------------------------------

/** Stable empty array — returning a fresh [] from the selector would give
 *  zustand a new reference every render and loop. */
const NO_MEALS: StoredMeal[] = [];

/** The food log for one day. Omit `date` to follow the store's selected day,
 *  which is what the Food tab does. */
export function useFoodLog(date?: string): Async<StoredMeal[]> {
  const selected = useFoodStore((s) => s.selectedDate);
  const day = date ?? selected;
  const data = useFoodStore((s) => s.byDate[day] ?? NO_MEALS);
  const hydrate = useCallback(() => hydrateFoodLog(day), [day]);
  const { isLoading, error, refetch } = useHydration(hydrate);
  return { data, isLoading, error, refetch };
}

export function useSavedFoods(): Async<ReturnType<typeof selectSaved>> {
  const data = useFoodStore(selectSaved);
  const { isLoading, error, refetch } = useHydration(hydrateSavedFoods);
  return { data, isLoading, error, refetch };
}
const selectSaved = (s: ReturnType<typeof useFoodStore.getState>) => s.savedFoods;

const catalogMatches = (q: string): FoodResult[] =>
  foodCatalog.filter((r) => r.name.toLowerCase().includes(q) || r.brand?.toLowerCase().includes(q));

/**
 * Manual food search. This used to filter an 8-item literal array and never
 * touch the network, so a reviewer typing "chicken" got a plausible-looking
 * result out of fiction, and "recents" was the first three entries of that same
 * array presented as the user's own recent foods. It now queries the real
 * /api/food/search; dev falls back to the local catalog when the backend is
 * unreachable so the screen stays usable without keys.
 */
export type FoodSearchState = {
  results: FoodSearchHit[];
  recents: FoodResult[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
};

export function useFoodSearch(query: string): FoodSearchState {
  const [results, setResults] = useState<FoodSearchHit[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [nonce, setNonce] = useState(0);
  const refetch = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    const q = query.trim();
    let alive = true;
    // Everything, including the empty-query reset, happens on the timer rather
    // than synchronously in the effect body — a synchronous setState here
    // cascades a second render pass on every keystroke.
    const id = setTimeout(() => {
      if (!alive) return;
      if (!q) {
        setResults([]);
        setError(null);
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      api.foodSearch
        .search(q)
        .then((rows) => {
          if (!alive) return;
          setResults(rows.map(foodResultFromApi));
          setError(null);
        })
        .catch((e: unknown) => {
          if (!alive) return;
          if (isDevBuild()) {
            setResults(catalogMatches(q.toLowerCase()));
            setError(null);
            return;
          }
          setResults([]);
          setError(e instanceof Error ? e : new Error('Search failed'));
        })
        .finally(() => {
          if (alive) setIsLoading(false);
        });
    }, 250);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [query, nonce]);

  // Recents are the user's OWN most recent logged items, not a canned list.
  const meals = useFoodStore((s) => s.meals);
  const recents = useMemo(() => {
    const seen = new Set<string>();
    const out: FoodResult[] = [];
    for (const m of [...meals].reverse()) {
      for (const it of [...m.items].reverse()) {
        const key = it.name.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        const per100 = it.quantityG > 0 ? Math.round((it.calories / it.quantityG) * 100) : it.calories;
        const scale = it.quantityG > 0 ? 100 / it.quantityG : 1;
        out.push({
          name: it.name,
          kcalPer100: per100,
          protein: it.protein * scale,
          carbs: it.carbs * scale,
          fat: it.fat * scale,
          fibre: it.fibre == null ? undefined : it.fibre * scale,
        });
        if (out.length === 5) return out;
      }
    }
    return out;
  }, [meals]);

  return { results, recents, isLoading, error, refetch };
}

// --- Macro totals (consumed derived from logged meals; targets from goals) ---

export type MacroTotals = Record<MacroKey, { consumed: number; target: number }>;

/** Today's rows, whatever day the Food tab is showing: Summary and Nutrition say "Today". */
const useTodayMeals = () => useFoodStore((s) => s.byDate[todayISO()] ?? NO_MEALS);

export function useDailyMacros(): MacroTotals {
  const meals = useTodayMeals();
  const goals = useEffectiveGoals();
  return useMemo(() => {
    const c = meals.reduce(
      (a, m) => ({
        calories: a.calories + m.calories,
        protein: a.protein + m.protein,
        carbs: a.carbs + m.carbs,
        fat: a.fat + m.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
    return {
      calories: { consumed: c.calories, target: goals.calories },
      protein: { consumed: c.protein, target: goals.protein },
      carbs: { consumed: c.carbs, target: goals.carbs },
      fat: { consumed: c.fat, target: goals.fat },
      // Real now: items carry fibre when the source that produced them had one
      // (Open Food Facts / USDA / a typed label). Items from a source without
      // fibre contribute nothing rather than a 0 — useFibreConsumed() below is
      // what tells a caller whether ANY of today's food knows its fibre.
      fibre: { consumed: fibreTotal(meals).consumed, target: goals.fibre },
    };
  }, [meals, goals]);
}

/** Today's fibre, or null when nothing logged today carries a fibre figure.
 *  Summary shows "Not tracked" for the null case instead of a bare 0 g. */
export function useFibreConsumed(): number | null {
  const meals = useTodayMeals();
  return useMemo(() => {
    const { consumed, known } = fibreTotal(meals);
    return known ? consumed : null;
  }, [meals]);
}

/** One local calendar day's macro totals, for the 7-day stacked chart
 *  (PHASE2_ROWS.md row 21 — data step only, chart wiring is the next step). */
export type WeeklyMacroDay = { date: string; protein: number; carbs: number; fat: number; fibre: number };

const WEEK_LENGTH = 7;

/** The last 7 local calendar days, oldest first, ending on today. */
function lastSevenDays(): string[] {
  const today = isoDate(new Date());
  return Array.from({ length: WEEK_LENGTH }, (_, i) => addDays(today, i - (WEEK_LENGTH - 1)));
}

function zeroWeek(): WeeklyMacroDay[] {
  return lastSevenDays().map((date) => ({ date, protein: 0, carbs: 0, fat: 0, fibre: 0 }));
}

/** The last 7 days' food log rows, one list() call per day (the endpoint takes
 *  a single exact date, same constraint noted on hydrateFoodLog above), in the
 *  order of lastSevenDays(). Also read by the meal reminder times. */
export function fetchWeekLogs(dates: string[] = lastSevenDays()): Promise<FoodLog[][]> {
  return Promise.all(dates.map((date) => api.foodLogs.list({ date })));
}

type WeekRows = { dates: string[]; rowsByDay: FoodLog[][] };

async function fetchWeekRows(): Promise<WeekRows> {
  const dates = lastSevenDays();
  const [rowsByDay] = await Promise.all([fetchWeekLogs(dates), loadQueue().then(showQueuedChanges)]);
  return { dates, rowsByDay };
}

/** Each day's rows summed into that day's totals, with the adds, scan confirms, edits
 *  and deletes still waiting to be sent, and without scans still under review
 *  (countsInTotals). A day with no rows sums to zero rather than being omitted. */
function weekTotals({ dates, rowsByDay }: WeekRows): WeeklyMacroDay[] {
  // Read after the fetch: one that landed meanwhile may be among the rows already.
  const queuedByDay = dates.map((date) => queuedCreates(date).map(logFromQueued));
  // A queued confirm stands in for its scan's row, which the server may have confirmed.
  const confirming = new Set(queuedByDay.flat().map((r) => r.scan_results?.scan_session_id));
  const isConfirming = ({ scan_results: scan }: FoodLog) => !!scan && confirming.has(scan.scan_session_id);
  return dates.map((date, i) => ({
    date,
    ...[...withLocalChanges(rowsByDay[i]).filter((r) => !isConfirming(r)), ...queuedByDay[i]]
      .filter((r) => countsInTotals({ status: r.status as StoredFoodItem['status'] }))
      .reduce(
        (a, r) => ({ protein: a.protein + r.protein, carbs: a.carbs + r.carbs, fat: a.fat + r.fat, fibre: a.fibre + r.fibre }),
        { protein: 0, carbs: 0, fat: 0, fibre: 0 },
      ),
  }));
}

/** Exported so it can be tested directly, the same way hydrateFoodLog/hydrateGym are. */
export const fetchWeeklyMacros = (): Promise<WeeklyMacroDay[]> => fetchWeekRows().then(weekTotals);

/** Changes when a food that counts toward the week is added, edited, saved or deleted. */
const weekFoods = ({ byDate }: { byDate: Record<string, StoredMeal[]> }): string =>
  lastSevenDays()
    .flatMap((date) => byDate[date] ?? [])
    .flatMap((m) => m.items.filter(countsInTotals))
    .map((it) => [it.id, it.version, it.protein, it.carbs, it.fat, it.fibre].join())
    .join(';');

/** The last 7 days' macro totals, oldest first, read again when a food of the week or
 *  the offline queue changes. A failed fetch leaves whatever this already had (zeros on
 *  first load), same degrade-without-fabricating contract as useHydration's other
 *  callers; after a change it shows that change over the rows last read. Another account
 *  starts again from zeros. */
export function useWeeklyMacros(): Async<WeeklyMacroDay[]> {
  const [data, setData] = useState<WeeklyMacroDay[]>(zeroWeek);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [nonce, setNonce] = useState(0);
  const lastRead = useRef<WeekRows | null>(null);
  const foods = useFoodStore(weekFoods);
  const queued = useSyncExternalStore(subscribe, pendingCount);
  const account = useSyncExternalStore(subscribe, queueAccount);
  const [readAs, setReadAs] = useState(account);
  if (readAs !== account) {
    setReadAs(account);
    setData(zeroWeek());
    setIsLoading(true);
    setError(null);
  }
  const refetch = useCallback(() => {
    lastRead.current = null;
    setIsLoading(true);
    setNonce((n) => n + 1);
  }, []);

  // Before the read below, which falls back on these rows.
  useEffect(() => {
    lastRead.current = null;
  }, [account]);

  useEffect(() => {
    let alive = true;
    fetchWeekRows()
      .catch((e: unknown) => {
        if (lastRead.current) return lastRead.current;
        throw e;
      })
      .then((rows) => {
        if (!alive) return;
        lastRead.current = rows;
        setData(weekTotals(rows));
        setError(null);
      })
      .catch((e: unknown) => {
        if (!alive) return;
        setError(e instanceof Error ? e : new Error('hydration failed'));
      })
      .finally(() => {
        if (alive) setIsLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [nonce, foods, queued, account]);

  return { data, isLoading, error, refetch };
}

// --- Gym --------------------------------------------------------------------

export type GymData = {
  streak: Streak;
  /** Days trained / frozen on this device, by date (V7 — the calendar itself is
   *  built from server sessions by useGymMonth + monthView). */
  loggedDays: LoggedDay[];
  frozenDates: string[];
  sessions: GymSession[];
};

export function useGym(): Async<GymData> {
  const streak = useGymStore((s) => s.streak);
  const loggedDays = useGymStore((s) => s.loggedDays);
  const frozenDates = useGymStore((s) => s.frozenDates);
  const sessions = useGymStore((s) => s.sessions);
  const { isLoading, error, refetch } = useHydration(hydrateGym);
  return { data: { streak, loggedDays, frozenDates, sessions }, isLoading, error, refetch };
}

// --- Goals + profile --------------------------------------------------------

/** Fetch the signed-in user's goals row and store it for useEffectiveGoals().
 *  A 404 ("no goals set" — no onboarding completed yet) is expected, not a
 *  failure: it just leaves serverGoals null, same as any other row this app
 *  hasn't created yet. */
export async function hydrateGoals(): Promise<void> {
  const read = api.goals.get().catch((e: unknown) => {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  });
  await storeInSession(read, (g) => {
    useSettingsStore.getState().setServerGoals(g ? goalsFromApi(g) : null);
    useUserStore.getState().setProfile(planFromGoals(g));
  });
}

export function useGoals(): Async<MacroGoals> {
  const { isLoading, error, refetch } = useHydration(hydrateGoals);
  return { data: useEffectiveGoals(), isLoading, error, refetch };
}

/** Fetch the server's own entitlement record and store it. Throws on failure,
 *  for an action whose caller tells the user. */
export async function refetchSubscription(): Promise<void> {
  await storeInSession(api.subscription.get(), (sub) =>
    useSettingsStore.getState().setServerEntitlement(entitlementFromApi(sub)),
  );
}

/** The background read. On any failure (network, 5xx) this leaves
 *  serverEntitlement exactly as it was — the Subscription screen keeps showing
 *  RevenueCat's own view rather than flipping to a fabricated "not subscribed"
 *  on a transient error. */
export const hydrateSubscription = (): Promise<void> => refetchSubscription().catch(() => {});

/** The server's cross-check on entitlement (GET /api/subscription), for
 *  screens that must not rely on the RevenueCat SDK alone — see
 *  Subscription (PHASE2_ROWS.md row 15). Null while unhydrated or when the
 *  server has no row yet; callers fall back to their own RevenueCat read. */
export function useServerEntitlement(): ServerEntitlement {
  useHydration(hydrateSubscription);
  return useSettingsStore((s) => s.serverEntitlement);
}

/** Hydrate the signed-in user's identity from the server. Nothing did this
 *  before the pre-submission audit, so the Account screen showed the seeded
 *  placeholder name and email as the user's own, permanently, even with a
 *  healthy backend. Identity comes from the verified token server-side, so
 *  whatever this returns is genuinely the caller's. */
export async function hydrateProfile(): Promise<void> {
  // Identity and body metrics live in different places server-side: the profile
  // row (from Clerk) and the onboarding row (the user's own answers). Both are
  // needed — the body metrics are what deriveGoals computes calorie and protein
  // targets from, and nothing wrote them into this store before, so every user
  // in a release build got the 1,200 kcal floor and 0 g protein.
  const read = Promise.all([api.profile.get(), api.onboarding.get().catch(() => null)]);
  await storeInSession(read, ([p, onb]) => {
    // Goal and activity edits from Profile live on the goals row. Once
    // hydrateGoals has landed it, the onboarding answers must not overwrite them.
    const fromOnboarding = bodyFromOnboarding(onb);
    const { goal: _goal, activityLevel: _activityLevel, ...metrics } = fromOnboarding;
    const goalsLanded = useSettingsStore.getState().serverGoals !== null;
    useUserStore.getState().setProfile({
      name: p.display_name ?? '',
      email: p.email ?? '',
      avatarUri: p.avatar_url ?? undefined,
      ...(goalsLanded ? metrics : fromOnboarding),
    });
  });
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

/** Fetch the user's diet and cuisine into the user store (restrictions and
 *  cuisines), for Profile > Preferences. */
export async function hydrateFoodPreferences(): Promise<void> {
  await storeInSession(api.onboarding.preferences.get(), (p) =>
    useUserStore.getState().setProfile({ cuisines: p.cuisines, restrictions: p.dietary_requirements }),
  );
}

export function useFoodPreferences(): Async<{ cuisines: string[]; dietary: string[] }> {
  const { isLoading, error, refetch } = useHydration(hydrateFoodPreferences);
  const cuisines = useUserStore((s) => s.profile.cuisines);
  const dietary = useUserStore((s) => s.profile.restrictions);
  return { data: { cuisines, dietary }, isLoading, error, refetch };
}

export function useUserProfile(): UserProfile {
  const profile = useUserStore((s) => s.profile);
  // Fire-and-forget on mount: a failure leaves whatever is already there
  // (empty in a release build) rather than throwing — same degradation
  // contract as every other hook here.
  useHydration(hydrateProfile);
  return profile;
}

// --- Dashboard --------------------------------------------------------------

// The "AI plan" and its rationale are not computed by anything — mockPlanReason
// is a first-person claim about THIS user ("you hit the gym 3/4 days this week
// … your sleep is averaging 6.8h") for a metric Lume does not even collect.
// Shipping that as the user's own plan is App Store 2.1. Dev keeps it so the
// screens stay reviewable; release gets an empty plan and the empty state.
const planForBuild = () => (isDevBuild() ? mockPlan : []);
const planReasonForBuild = () => (isDevBuild() ? mockPlanReason : null);

/**
 * Summary's data. It reads the gym store (streak) and the food store (macros),
 * which the Gym and Food tabs own — and it used to rely on one of those tabs
 * having run first: its `isLoading` was a 600ms cosmetic timer and the only real
 * fetch was pull-to-refresh. So a cold launch that stayed on Summary showed the
 * SEEDED streak and macros as though they were current, forever (13 days in dev,
 * 0 in a release build). It now hydrates on its own mount, like every other tab,
 * and each read's loading flag is true until it actually settles so the screen can say
 * "loading" instead of showing a seed as fact.
 *
 * The food read is the macros and the gym read is the streak and the gym card, so
 * each loads, fails and retries on its own: one says nothing about the other. `refetch`
 * reads everything, for pull-to-refresh. The profile
 * read's error is deliberately unused: the avatar already falls back to a glyph
 * when there is no name, which is honest on its own.
 *
 * ponytail: no cache/staleness layer, deliberately — useHydration has none for
 * any other screen either, so visiting Gym or Food after this still refetches
 * exactly as it did before. Add one in useHydration for everyone if it matters.
 */
export function useDashboard() {
  const profile = useUserStore((s) => s.profile);
  const streak = useGymStore((s) => s.streak);
  const macros = useDailyMacros();
  const { isLoading: foodLoading, error: foodError, refetch: refetchFood } = useHydration(hydrateFoodLog);
  const { isLoading: gymLoading, error: gymError, refetch: refetchGym } = useHydration(hydrateGym);
  const { refetch: refetchProfile } = useHydration(hydrateProfile);
  const refetch = useCallback(() => {
    refetchFood();
    refetchGym();
    refetchProfile();
  }, [refetchFood, refetchGym, refetchProfile]);
  return {
    data: { profile, streak, macros, plan: planForBuild(), planReason: planReasonForBuild() },
    foodLoading,
    foodError,
    refetchFood,
    gymLoading,
    gymError,
    refetchGym,
    refetch,
  };
}

/** Today's plan. Empty outside dev until the server actually generates one. */
export function usePlan() {
  return { plan: planForBuild(), reason: planReasonForBuild() };
}

// (useSubscription was deleted in the Phase 14 audit: the subscription screen
// now reads entitlement truthfully from the billing seam instead of rendering
// the mock as if it were the user's real plan.)

