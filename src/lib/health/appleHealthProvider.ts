// Row 11 · The real Health provider: reads HealthKit through the native module in
// appleHealth.ts, read only. A native error reads as null, the same as no data, so
// it never reaches the UI. iOS shows one sheet for every read type, so asking for
// any kind asks for all of them.
import { addDays, fromIso, isoDate } from '@/lib/date/localDate';

import * as appleHealth from './appleHealth';
import { HEALTH_KINDS, type HealthKind, type HealthProvider } from './types';

// ponytail: kept in memory, so after a relaunch every kind reads not_determined again;
// asking again is harmless on iOS (the sheet is not shown twice). Persist it if a screen needs it across launches.
const asked = new Set<HealthKind>();

/** Null on a native error or when there is nothing to show. */
async function orNull<T>(read: () => Promise<T>, empty: (value: T) => boolean): Promise<T | null> {
  try {
    const value = await read();
    return empty(value) ? null : value;
  } catch {
    return null;
  }
}

const noTotal = (n: number) => !(n > 0);
const noSamples = (list: unknown[]) => list.length === 0;

/** The local calendar day that contains `day`, midnight to the next midnight. */
function localDay(day: Date): [Date, Date] {
  const iso = isoDate(day);
  return [fromIso(iso), fromIso(addDays(iso, 1))];
}

export const appleHealthProvider: HealthProvider & { isAvailable(): boolean; resetRequested(): void } = {
  isAvailable: appleHealth.isAvailable,
  /** Forgets which kinds were asked, so every kind reads not_determined again. */
  resetRequested() {
    asked.clear();
  },
  async getAuthorization(kind) {
    return asked.has(kind) ? 'requested' : 'not_determined';
  },
  async requestRead(kinds) {
    const shown = await appleHealth.requestPermissions().catch(() => false);
    if (shown) HEALTH_KINDS.forEach((kind) => asked.add(kind));
    return Object.fromEntries(kinds.map((kind) => [kind, asked.has(kind) ? 'requested' : 'not_determined']));
  },
  readSteps: (day) => orNull(() => appleHealth.readSteps(...localDay(day)), noTotal),
  readActiveEnergy: (day) => orNull(() => appleHealth.readActiveEnergy(...localDay(day)), noTotal),
  readBodyMass: ({ start, end }) => orNull(() => appleHealth.readBodyMass(start, end), noSamples),
  readWorkouts: ({ start, end }) => orNull(() => appleHealth.readWorkouts(start, end), noSamples),
};
