// Apple Health body mass for the Goals weight trend, read through the Health
// provider. Nothing is read while the Apple Health setting is off, which it is by
// default. A read that is not granted, finds nothing or fails gives no samples.
import { addDays, fromIso, isoDate } from '@/lib/date/localDate';
import { getHealthProvider, type BodyMassSample } from '@/lib/health';
import { useSettingsStore } from '@/lib/settings/store';
import { useApi } from './gymSchedule';

/** How far back the trend reads, in device calendar days. */
export const HEALTH_BODY_MASS_DAYS = 90;

export function useHealthBodyMass(): { samples: BodyMassSample[]; isLoading: boolean } {
  const enabled = useSettingsStore((s) => s.appleHealthEnabled);
  const { data, loading } = useApi<BodyMassSample[]>(
    async () =>
      enabled
        ? ((await getHealthProvider().readBodyMass({
            start: fromIso(addDays(isoDate(), -HEALTH_BODY_MASS_DAYS)),
            end: new Date(),
          })) ?? [])
        : [],
    [],
    [enabled],
  );
  return { samples: data, isLoading: loading };
}
