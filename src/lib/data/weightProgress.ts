// What a weight progress view reads: the trend's points, the latest weight and where
// it came from, and how far the weight moved over a chosen window. A weight that is
// not known is a status, never 0. Nothing here draws.
import { useMemo } from 'react';

import { addDays, isoDate } from '@/lib/date/localDate';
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
  /** One point per device day, oldest first, in `unit`. None while loading or after a failed read. */
  points: BodyWeightPoint[];
  /** Days with a weight: two entries on one day count once. */
  count: number;
  /** Whether any point is an Apple Health sample. */
  includesHealth: boolean;
  /** Every logged weigh-in as read, in kg. Kept while they are read again; none after a failed read. */
  weighIns: WeighIn[];
  unit: WeightUnit;
};

export type WeightProgress = Read &
  (
    | { status: 'loading' }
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

export function useWeightProgress(window: WeightWindow): WeightProgress {
  const unit = useUnitPreferences().weight;
  const read = useBodyWeight();
  const health = useHealthBodyMass();
  const isSettled = !read.isLoading && !health.isLoading && !read.error;
  const points = useMemo(
    () => (isSettled ? bodyWeightPoints(read.data, unit, health.samples) : []),
    [isSettled, read.data, unit, health.samples],
  );
  const weighIns = useMemo(() => read.data.map(toWeighIn), [read.data]);
  const base = {
    refetch: read.refetch,
    weighIns,
    points,
    count: points.length,
    includesHealth: points.some((p) => p.source === 'health'),
    unit,
  };
  if (!isSettled) return { ...base, status: read.isLoading || health.isLoading ? 'loading' : 'error' };
  const { latest, change } = weightProgress(points, window);
  return latest ? { ...base, status: 'ready', first: points[0], latest, change } : { ...base, status: 'empty' };
}
