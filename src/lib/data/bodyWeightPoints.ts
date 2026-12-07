// The logged body weights as points for the Goals weight trend. Pure, so the
// rules can be tested without rendering.
import type { BodyWeight } from '@/lib/api';
import { displayToKg, kgToDisplay, type WeightUnit } from '@/lib/units';

/** One calendar day's weight, in the unit asked for, to one decimal. */
export type BodyWeightPoint = { date: string; weight: number };

/** One point per calendar day, oldest first, in `unit`. The latest entry of a day
 *  wins. A row's `date` is the device's calendar day at the time it was logged, so
 *  it is read as written and never through a Date, which would parse it as UTC and
 *  move an entry logged just after midnight in Adelaide to the day before. */
export function bodyWeightPoints(rows: BodyWeight[], unit: WeightUnit): BodyWeightPoint[] {
  const latest = new Map<string, BodyWeight>();
  for (const row of rows) {
    const day = row.date.slice(0, 10);
    const kept = latest.get(day);
    if (!kept || Date.parse(row.created_at) >= Date.parse(kept.created_at)) latest.set(day, row);
  }
  return [...latest]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([date, row]) => ({ date, weight: kgToDisplay(displayToKg(row.weight, row.unit === 'lb' ? 'lb' : 'kg'), unit) }));
}
