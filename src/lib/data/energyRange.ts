// Energy over a window longer than one week, plus the small date helpers the
// four Summary detail screens share.
//
// GET /api/energy-balance/week takes an END DATE, so two calls seven days apart
// return fourteen REAL server-computed days. Nothing here interpolates, back-
// fills or estimates: a day the server could not compute keeps its nulls, and
// every caller is expected to draw that as a GAP rather than a zero (a zero bar
// would claim the user ate or burned nothing that day).
//
// Failure posture copied from useEnergyWeek (./energy.ts): loading starts true
// and only clears in .finally, any failure yields no data, nothing throws.
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

import { api } from '@/lib/api';
import { dateLocale } from '@/lib/formatting';
import i18n from '@/lib/i18n';
import { queueSession, subscribe } from '@/lib/offline/queue';
import { isEnergyWeek } from './gymShapes';
import { todayISO } from './mappers';
import { readInSession } from './session';
import type { EnergyBalance } from '@/lib/types';

/** One calendar day in ms — clock arithmetic, not an animation duration. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** Shift a YYYY-MM-DD by whole days. Read as UTC so no timezone can slide the
 *  calendar day the server keyed the row by. Returns the input unchanged if it
 *  is not a date, so a malformed row can never produce "NaN-NaN-NaN". */
export function shiftISO(date: string, days: number): string {
  const t = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(t)) return date;
  return new Date(t + days * DAY_MS).toISOString().slice(0, 10);
}

/** The `n` calendar days ending on `end`, oldest first. */
export function lastNDates(end: string, n: number): string[] {
  return Array.from({ length: n }, (_, i) => shiftISO(end, i - (n - 1)));
}

/** Merge overlapping windows into one series, oldest first, one entry per date.
 *  Later arguments win a collision — they are the fresher read of the same day. */
export function mergeDays(...windows: (EnergyBalance[] | undefined)[]): EnergyBalance[] {
  const byDate = new Map<string, EnergyBalance>();
  for (const w of windows) for (const d of w ?? []) byDate.set(d.date, d);
  return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
}

/** Total burn for a day, or null when the server could not compute one.
 *  NEVER falls back to 0 or to calories_out_exercise alone: both would draw a
 *  burn figure the backend explicitly declined to state. */
export function burnOf(d: EnergyBalance): number | null {
  return d.calories_out_total;
}

/** Net (intake − burn) for a day, or null. Same rule as burnOf: a day without a
 *  net is a gap in the chart and an em dash in the list, not a zero. */
export function netOf(d: EnergyBalance): number | null {
  return d.net_balance;
}

/** "Mon" for a YYYY-MM-DD, in the app language — a day's spoken label.
 *  Parsed at local midnight, matching todayISO(). */
export function weekdayShort(date: string): string {
  const d = new Date(`${date}T00:00:00`);
  return Number.isNaN(d.getTime()) ? date : d.toLocaleDateString(dateLocale(i18n.language), { weekday: 'short' });
}

/** "M" for a YYYY-MM-DD — a chart axis letter from calendar.weekdayLetters
 *  (Monday first), not Intl: Hermes ignores `weekday: 'narrow'`. */
export function weekdayLetter(date: string): string {
  const d = new Date(`${date}T00:00:00`);
  return Number.isNaN(d.getTime()) ? date : [...i18n.t('calendar.weekdayLetters')][(d.getDay() + 6) % 7];
}

/** "9 Aug" for a YYYY-MM-DD in the app language — the 14-day axis label, day
 *  before month as in the design. */
export function dayMonth(date: string): string {
  const d = new Date(`${date}T00:00:00`);
  return Number.isNaN(d.getTime()) ? date : `${d.getDate()} ${d.toLocaleDateString(dateLocale(i18n.language), { month: 'short' })}`;
}

/** Mean of the values, or null when there are none — never 0, which would read
 *  as "you averaged nothing" instead of "there is nothing to average". */
export function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export type EnergyRange = {
  /** Up to 14 server days, oldest first. Short when the user is newer than that. */
  days: EnergyBalance[];
  loading: boolean;
  /** A window failed and the other had no days, so `days` is the empty fallback, not a real "no data". */
  isError: boolean;
  refetch: () => void;
};

/** The days of both week windows. One failing still gives the other's real days; with none
 *  to give, the failure is the answer, so it never passes for "no data". */
async function readWindows(end: string): Promise<EnergyBalance[]> {
  const readWeek = (to: string) => readInSession(api.energy.getWeek(to), isEnergyWeek);
  const [recent, earlier] = await Promise.allSettled([readWeek(end), readWeek(shiftISO(end, -7))]);
  const days = mergeDays(
    earlier.status === 'fulfilled' ? earlier.value.days : undefined,
    recent.status === 'fulfilled' ? recent.value.days : undefined,
  );
  const failed = [recent, earlier].find((w) => w.status === 'rejected');
  if (days.length === 0 && failed) throw failed.reason;
  return days;
}

/** 14 real days of energy balance up to `end`: its week plus the one before it. */
export function useEnergyRange(end: string = todayISO()): EnergyRange {
  // Device-local calendar, same anchor useEnergyWeek uses — food writes are
  // stamped with todayISO(), so the window has to ask for the same day. A screen
  // that stays open past midnight passes its day, as for useEnergyWeek.
  const [days, setDays] = useState<EnergyBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [nonce, setNonce] = useState(0);

  // The last account's days go in the render that sees the change, as for useEnergyWeek.
  const session = useSyncExternalStore(subscribe, queueSession);
  const [readIn, setReadIn] = useState(session);
  if (readIn !== session) {
    setReadIn(session);
    setDays([]);
    setLoading(true);
    setIsError(false);
  }

  useEffect(() => {
    let active = true;
    // Guarded as a whole too: a window answered before its user left can wait on one answered after.
    readInSession(readWindows(end), Array.isArray)
      .then((range) => {
        if (!active) return;
        setDays(range);
        setIsError(false);
      })
      .catch(() => {
        if (!active) return;
        setDays([]);
        setIsError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [end, nonce, session]);

  const refetch = useCallback(() => {
    setLoading(true);
    setNonce((n) => n + 1);
  }, []);

  return { days, loading, isError, refetch };
}
