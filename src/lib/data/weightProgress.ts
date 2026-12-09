// What a weight progress view reads: the latest weight, where it came from, and how
// far the weight moved over a chosen window. A weight that is not known is a status,
// never 0. Nothing here draws.
import { addDays, isoDate } from '@/lib/date/localDate';
import { useUnitPreferences } from '@/lib/settings/store';
import type { WeightUnit } from '@/lib/units';
import { bodyWeightChange } from './bodyWeightChange';
import { bodyWeightPoints, type BodyWeightPoint } from './bodyWeightPoints';
import { useBodyWeight } from './useBodyWeight';
import { useHealthBodyMass } from './useHealthBodyMass';

export type WeightProgress =
  | { status: 'loading' }
  | { status: 'error'; refetch: () => void }
  /** No weigh-in and no Health sample: the weight is unknown. */
  | { status: 'empty' }
  /** `change` is null with fewer than two days of weight inside the window. */
  | { status: 'ready'; latest: BodyWeightPoint; change: number | null; unit: WeightUnit };

/** The latest point of all, and the change from the first to the latest point of the
 *  last `windowDays` device days (today included), in the points' own unit. */
export function weightProgress(
  points: BodyWeightPoint[],
  windowDays: number,
  today: string = isoDate(),
): { latest: BodyWeightPoint | null; change: number | null } {
  const from = addDays(today, -windowDays);
  return {
    latest: points[points.length - 1] ?? null,
    change: bodyWeightChange(points.filter((p) => p.date >= from && p.date <= today)),
  };
}

export function useWeightProgress(windowDays: number): WeightProgress {
  const unit = useUnitPreferences().weight;
  const read = useBodyWeight();
  const health = useHealthBodyMass();
  if (read.isLoading || health.isLoading) return { status: 'loading' };
  if (read.error) return { status: 'error', refetch: read.refetch };
  const { latest, change } = weightProgress(bodyWeightPoints(read.data, unit, health.samples), windowDays);
  return latest ? { status: 'ready', latest, change, unit } : { status: 'empty' };
}
