// What a weight progress view reads: the trend's points, the latest weight and where
// it came from, and how far the weight moved over a chosen window. A weight that is
// not known is a status, never 0. Nothing here draws.
import { useMemo, useState, useSyncExternalStore } from 'react';

import type { BodyWeight } from '@/lib/api';
import { addDays, isoDate } from '@/lib/date/localDate';
import { queueSession, subscribe } from '@/lib/offline/queue';
import { useUnitPreferences } from '@/lib/settings/store';
import type { WeightUnit } from '@/lib/units';
import { bodyWeightChange } from './bodyWeightChange';
import { bodyWeightPoints, type BodyWeightPoint } from './bodyWeightPoints';
import { useBodyWeight } from './useBodyWeight';
import { useHealthBodyMass } from './useHealthBodyMass';
import { toWeighIn, type WeighIn } from './weighIns';

/** Device days counted back from today (today included), or the whole trend. */
export type WeightWindow = number | 'all';

type Read = {
  /** Reads the logged weights again, whatever the status. */
  refetch: () => void;
  /** One point per device day, oldest first, in `unit`, from the last read that worked. None until one has. */
  points: BodyWeightPoint[];
  /** Days with a weight: two entries on one day count once. */
  count: number;
  /** Whether any point is an Apple Health sample. */
  includesHealth: boolean;
  /** Every logged weigh-in of the last read that worked, in kg. Kept while they are read again and
   *  after a read again fails; none until a read has worked, and none of another account's. */
  weighIns: WeighIn[];
  unit: WeightUnit;
  /** The latest read failed after an earlier one worked: what that one read is still given, for a view to keep beside Retry. */
  rereadFailed: boolean;
};

export type WeightProgress = Read &
  (
    /** Nothing read yet. */
    | { status: 'loading' }
    /** The read failed with nothing read before it. */
    | { status: 'error' }
    /** No weigh-in and no Health sample: the weight is unknown. */
    | { status: 'empty' }
    /** `change` is null with fewer than two days of weight inside the window. */
    | { status: 'ready'; first: BodyWeightPoint; latest: BodyWeightPoint; change: number | null }
  );

/** The latest point of all, and the change from the first to the latest point of the
 *  window, in the points' own unit. */
export function weightProgress(
  points: BodyWeightPoint[],
  window: WeightWindow,
  today: string = isoDate(),
): { latest: BodyWeightPoint | null; change: number | null } {
  const inWindow = window === 'all' ? points : points.filter((p) => p.date >= addDays(today, -window) && p.date <= today);
  return { latest: points[points.length - 1] ?? null, change: bodyWeightChange(inWindow) };
}

/** The weight progress of the signed-in user. Once a read has worked, what it read stays
 *  through a read again and a failed one: the status stays `ready` or `empty`, and
 *  `rereadFailed` says the latest read failed. `loading` and `error` are only for an account
 *  with nothing read yet. */
export function useWeightProgress(window: WeightWindow): WeightProgress {
  const unit = useUnitPreferences().weight;
  const read = useBodyWeight();
  // The shared read answers a failure with no rows, so the last rows that were read are held here.
  const session = useSyncExternalStore(subscribe, queueSession);
  const [held, setHeld] = useState<{ session: number; rows: BodyWeight[] | null }>({ session, rows: null });
  if (held.session !== session) setHeld({ session, rows: null });
  else if (!read.isLoading && !read.error && held.rows !== read.data) setHeld({ session, rows: read.data });
  const health = useHealthBodyMass();
  const rows = health.isLoading ? null : held.rows;
  const points = useMemo(() => (rows ? bodyWeightPoints(rows, unit, health.samples) : []), [rows, unit, health.samples]);
  const weighIns = useMemo(() => (held.rows ?? []).map(toWeighIn), [held.rows]);
  const base = {
    refetch: read.refetch,
    weighIns,
    points,
    count: points.length,
    includesHealth: points.some((p) => p.source === 'health'),
    unit,
    rereadFailed: rows != null && read.error && !read.isLoading,
  };
  if (!rows) return { ...base, status: read.isLoading || health.isLoading ? 'loading' : 'error' };
  const { latest, change } = weightProgress(points, window);
  return latest ? { ...base, status: 'ready', first: points[0], latest, change } : { ...base, status: 'empty' };
}
