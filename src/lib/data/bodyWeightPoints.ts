// The logged body weights and Apple Health body mass samples as points for the
// Goals weight trend. Pure, so the rules can be tested without rendering.
import type { BodyWeight } from '@/lib/api';
import { isoDate } from '@/lib/date/localDate';
import type { BodyMassSample } from '@/lib/health';
import { isBodyWeightKg, round1 } from '@/lib/onboarding/bodyWeight';
import { displayToKg, kgToDisplay, type WeightUnit } from '@/lib/units';

type Source = 'manual' | 'health';

/** One calendar day's weight, in the unit asked for, to one decimal, and where it came from. */
export type BodyWeightPoint = { date: string; weight: number; source: Source };

/** One point per calendar day, oldest first, in `unit`. The latest entry of a day
 *  wins, and a logged weight wins over a Health sample of the same day whatever
 *  their times. A weight outside the 30 to 300 kg band, read to one decimal as a
 *  typed one is, is no body weight and is left out, so it is never shown as 0. A row's `date` is the device's calendar day at the time it was
 *  logged, so it is read as written and never through a Date, which would parse it
 *  as UTC and move an entry logged just after midnight in Adelaide to the day
 *  before. A Health sample is an instant, so its day is the device's day at that instant. */
export function bodyWeightPoints(rows: BodyWeight[], unit: WeightUnit, healthSamples: BodyMassSample[] = []): BodyWeightPoint[] {
  const latest = new Map<string, { at: number; kg: number; source: Source }>();
  const offer = (day: string, at: number, kg: number, source: Source) => {
    if (!isBodyWeightKg(round1(kg))) return;
    const kept = latest.get(day);
    if (!kept || (source === kept.source ? at >= kept.at : source === 'manual')) latest.set(day, { at, kg, source });
  };
  for (const row of rows) {
    offer(row.date.slice(0, 10), Date.parse(row.created_at), displayToKg(row.weight, row.unit === 'lb' ? 'lb' : 'kg'), 'manual');
  }
  for (const sample of healthSamples) {
    const at = Date.parse(sample.at);
    if (!Number.isNaN(at)) offer(isoDate(new Date(at)), at, sample.kg, 'health');
  }
  return [...latest]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([date, { kg, source }]) => ({ date, weight: kgToDisplay(kg, unit), source }));
}
