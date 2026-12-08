// Which days have food logged — the dots under the week strip and on the month
// calendar (architecture items 3 and 5).
//
// GET /api/food/days returns exactly this set — the distinct dates the
// authenticated user has at least one food row on, deduped and sorted by the
// database. It replaced the previous approach, which called GET /api/food/logs
// with no date and pulled the user's ENTIRE unpaginated log history, with every
// macro and scan_results blob on every row, only to read the `date` off each one.
//
// Every dot still stands for a real row; a day with no logs simply has no dot.
// A failed call reports `error` and keeps whatever dots it already had, so the
// caller can say "couldn't load" instead of passing an outage off as an empty
// log (the same contract as useHydration's callers in ./hooks).
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import { api } from '@/lib/api';
import { addDays, fromIso, isoDate } from '@/lib/date/localDate';
import { queueSession, subscribe } from '@/lib/offline/queue';
import { useFoodStore } from './foodStore';
import type { Async } from './hooks';

/** `data` and `isLoading` follow Async like useGoals; `days` and `loading` are
 *  the same values under the names the Food tab and calendar already read. */
export type LoggedDays = Async<ReadonlySet<string>> & {
  /** ISO YYYY-MM-DD strings that have at least one food row. */
  days: ReadonlySet<string>;
  loading: boolean;
};

const EMPTY: ReadonlySet<string> = new Set<string>();

export function useLoggedDays(): LoggedDays {
  const [days, setDays] = useState<ReadonlySet<string>>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [nonce, setNonce] = useState(0);

  // The last account's days go in the render that sees the change, before the new read.
  const session = useSyncExternalStore(subscribe, queueSession);
  const [readIn, setReadIn] = useState(session);
  if (readIn !== session) {
    setReadIn(session);
    setDays(EMPTY);
    setError(null);
    setLoading(true);
  }

  useEffect(() => {
    let active = true;
    api.foodLogs
      .days()
      .then((dates) => {
        if (!active) return;
        // `?? []` keeps a null body a dotless calendar rather than a crash.
        setDays(new Set(dates ?? []));
        setError(null); // a later success clears an earlier failure
      })
      .catch((e: unknown) => {
        // No backend, or the call failed. Report it and leave the dots alone:
        // an empty set here would claim "nothing logged", which we do not know.
        if (active) setError(e instanceof Error ? e : new Error('logged days failed'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [nonce, session]);

  const refetch = useCallback(() => {
    setLoading(true);
    setNonce((n) => n + 1);
  }, []);

  // A day this device holds is told by its own rows: the first meal logged puts its dot on,
  // and the last one deleted takes it off, before the next read.
  const byDate = useFoodStore((s) => s.byDate);
  const shown = useMemo(() => {
    const out = new Set(days);
    for (const [day, meals] of Object.entries(byDate)) {
      if (meals.some((m) => m.items.length > 0)) out.add(day);
      else out.delete(day);
    }
    return out;
  }, [days, byDate]);

  return { data: shown, days: shown, isLoading: loading, loading, error, refetch };
}

// --- pure calendar helpers, exported so the node suite can test them directly ---

/** The seven ISO dates of the week containing `iso`, Monday first. */
export function weekOf(iso: string): string[] {
  const d = fromIso(iso);
  // getDay(): 0 = Sunday. Shift so Monday starts the week, as the design draws it.
  const mondayOffset = (d.getDay() + 6) % 7;
  const monday = addDays(iso, -mondayOffset);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** Every cell of the month grid containing `iso`: the month's days padded with
 *  nulls so the first lands under its weekday column (Monday first). */
export function monthGrid(iso: string): (string | null)[] {
  const d = fromIso(iso);
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const daysInMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(isoDate(new Date(d.getFullYear(), d.getMonth(), day)));
  }
  return cells;
}

/** `iso` moved by whole months, clamped to the target month's length. */
export function addMonths(iso: string, delta: number): string {
  const d = fromIso(iso);
  const target = new Date(d.getFullYear(), d.getMonth() + delta, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return isoDate(new Date(target.getFullYear(), target.getMonth(), Math.min(d.getDate(), lastDay)));
}
