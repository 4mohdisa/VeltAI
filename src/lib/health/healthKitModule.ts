// Row 11 · The HealthKit native module behind appleHealth.ts, built on
// @kingstinct/react-native-healthkit (HEALTH_BRIDGE.md says why). Read only: it asks
// to read and never to share. It does not catch read errors itself; the provider in
// appleHealthProvider.ts turns any failure into no data, so nothing reaches the UI.
import {
  isHealthDataAvailable,
  queryQuantitySamples,
  queryStatisticsForQuantity,
  queryWorkoutSamples,
  requestAuthorization,
  WorkoutActivityType,
  type ObjectTypeIdentifier,
  type Quantity,
  type QuantityTypeIdentifier,
} from '@kingstinct/react-native-healthkit';

import { __setNativeModule, type NativeHealthModule } from './appleHealth';

/** The read types appleHealth.ts asks for, as HealthKit identifiers. */
const HK_READ_TYPES: Record<string, ObjectTypeIdentifier> = {
  StepCount: 'HKQuantityTypeIdentifierStepCount',
  ActiveEnergyBurned: 'HKQuantityTypeIdentifierActiveEnergyBurned',
  BodyMass: 'HKQuantityTypeIdentifierBodyMass',
  Workout: 'HKWorkoutTypeIdentifier',
  DistanceWalkingRunning: 'HKQuantityTypeIdentifierDistanceWalkingRunning',
};

// Workouts come back in the user's preferred units; these turn them into kcal and metres.
const KCAL_PER: Record<string, number> = { kcal: 1, Cal: 1, kJ: 1 / 4.184 };
const METRES_PER: Record<string, number> = { m: 1, km: 1000, mi: 1609.344, yd: 0.9144, ft: 0.3048 };

/** The quantity in the wanted unit; undefined when it is missing or its unit is unknown. */
function inUnit(q: Quantity | undefined, per: Record<string, number>): number | undefined {
  const factor = q ? per[q.unit] : undefined;
  return q && factor !== undefined ? q.quantity * factor : undefined;
}

const dateFilter = (startDate: Date, endDate: Date) => ({ filter: { date: { startDate, endDate } } });

async function sum(identifier: QuantityTypeIdentifier, unit: string, start: Date, end: Date): Promise<number> {
  const stats = await queryStatisticsForQuantity(identifier, ['cumulativeSum'], { ...dateFilter(start, end), unit });
  return stats.sumQuantity?.quantity ?? 0;
}

/** 'traditionalStrengthTraining' → 'TraditionalStrengthTraining', the name mapHealthKitType reads. */
const activityName = (type: WorkoutActivityType) => {
  const name = WorkoutActivityType[type] ?? 'other';
  return name.charAt(0).toUpperCase() + name.slice(1);
};

export const healthKitModule: NativeHealthModule = {
  isAvailable() {
    try {
      return isHealthDataAvailable();
    } catch {
      return false;
    }
  },
  requestPermissions(read) {
    return requestAuthorization({ toRead: read.map((type) => HK_READ_TYPES[type]).filter(Boolean) });
  },
  getSteps: (start, end) => sum('HKQuantityTypeIdentifierStepCount', 'count', start, end),
  getActiveEnergy: (start, end) => sum('HKQuantityTypeIdentifierActiveEnergyBurned', 'kcal', start, end),
  async getBodyMass(start, end) {
    const samples = await queryQuantitySamples('HKQuantityTypeIdentifierBodyMass', { limit: 0, unit: 'kg', ...dateFilter(start, end) });
    return samples.map((s) => ({ at: s.startDate.toISOString(), kg: s.quantity }));
  },
  async getWorkouts(start, end) {
    const workouts = await queryWorkoutSamples({ limit: 0, ...dateFilter(start, end) });
    return workouts.map((w) => {
      const workout = {
        uuid: w.uuid,
        activityType: activityName(w.workoutActivityType),
        start: w.startDate.toISOString(),
        end: w.endDate.toISOString(),
        totalEnergyBurnedKcal: inUnit(w.totalEnergyBurned, KCAL_PER),
        totalDistanceMeters: inUnit(w.totalDistance, METRES_PER),
      };
      w.dispose();
      return workout;
    });
  },
};

/** At app start: Health reads go through HealthKit wherever the library is linked. */
export function connectHealthKit(): void {
  __setNativeModule(healthKitModule);
}
