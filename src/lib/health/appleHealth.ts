// Apple Health (HealthKit) service layer, read only: it asks for read access and
// never writes to Health.
//
// STATUS: the native bridge is `@kingstinct/react-native-healthkit` 16.2.0
// (HEALTH_BRIDGE.md). Its adapter, `healthKitModule.ts`, is plugged in at app
// start through `__setNativeModule`. Until then, and in a build or on a device
// without HealthKit, `isAvailable()` is false and every call returns its
// empty/false result. The read permission flow, workout → exercise mapping,
// parameter mapping and import dedupe by HealthKit UUID are unit-tested behind
// that same seam.

import type { BodyMassSample, HealthWorkout } from './types';

// --- Native surface (what the adapter in healthKitModule.ts provides) ---------

export type NativeWorkout = {
  uuid: string;
  activityType: string; // HKWorkoutActivityType name, e.g. 'Running'
  start: string; //        ISO 8601
  end: string; //          ISO 8601
  totalEnergyBurnedKcal?: number;
  totalDistanceMeters?: number;
};

export type NativeHealthModule = {
  isAvailable(): boolean;
  requestPermissions(read: string[]): Promise<boolean>;
  getSteps(start: Date, end: Date): Promise<number>;
  getActiveEnergy(start: Date, end: Date): Promise<number>;
  getBodyMass(start: Date, end: Date): Promise<BodyMassSample[]>;
  getWorkouts(start: Date, end: Date): Promise<NativeWorkout[]>;
};

// Set at app start by connectHealthKit in healthKitModule.ts, or by tests. While
// it is null, every call returns its empty/false result.
let nativeModule: NativeHealthModule | null = null;

/** Wire the native HealthKit module (or a mock in tests). */
export function __setNativeModule(m: NativeHealthModule | null): void {
  nativeModule = m;
}

const READ_TYPES = ['StepCount', 'ActiveEnergyBurned', 'BodyMass', 'Workout', 'DistanceWalkingRunning'];

// --- Public API (guarded by isAvailable) --------------------------------------

/** True only when the native HealthKit module is present and available. */
export function isAvailable(): boolean {
  return nativeModule?.isAvailable() ?? false;
}

/** Ask for HealthKit read permission. Resolves false when unavailable. */
export async function requestPermissions(): Promise<boolean> {
  if (!nativeModule) return false;
  return nativeModule.requestPermissions(READ_TYPES);
}

/** Sum of steps in [start, end]. 0 when unavailable. */
export async function readSteps(start: Date, end: Date): Promise<number> {
  if (!nativeModule) return 0;
  return nativeModule.getSteps(start, end);
}

/** Sum of active energy (kcal) burned in [start, end]. 0 when unavailable. */
export async function readActiveEnergy(start: Date, end: Date): Promise<number> {
  if (!nativeModule) return 0;
  return nativeModule.getActiveEnergy(start, end);
}

/** Weight samples in [start, end]. Empty when unavailable. */
export async function readBodyMass(start: Date, end: Date): Promise<BodyMassSample[]> {
  if (!nativeModule) return [];
  return nativeModule.getBodyMass(start, end);
}

/** Workouts in [start, end], mapped to library exercises + parameters. Empty when unavailable. */
export async function readWorkouts(start: Date, end: Date): Promise<HealthWorkout[]> {
  if (!nativeModule) return [];
  const raw = await nativeModule.getWorkouts(start, end);
  return raw.map(mapWorkout);
}

// --- Mapping (pure, tested) ---------------------------------------------------

/** Map a HKWorkoutActivityType name to a library exercise name + session type. */
export function mapHealthKitType(activityType: string): { name: string; sessionType: 'cardio' | 'strength' } {
  switch (activityType) {
    case 'Running':
      return { name: 'Running', sessionType: 'cardio' };
    case 'Cycling':
      return { name: 'Cycling', sessionType: 'cardio' };
    case 'Swimming':
      return { name: 'Swimming', sessionType: 'cardio' };
    case 'Walking':
    case 'Hiking':
      return { name: 'Incline Walking', sessionType: 'cardio' };
    case 'Rowing':
      return { name: 'Rowing', sessionType: 'cardio' };
    case 'Elliptical':
      return { name: 'Elliptical Trainer', sessionType: 'cardio' };
    case 'StairClimbing':
      return { name: 'Stair Climber', sessionType: 'cardio' };
    case 'JumpRope':
      return { name: 'Jump Rope', sessionType: 'cardio' };
    case 'TraditionalStrengthTraining':
    case 'FunctionalStrengthTraining':
    case 'CrossTraining':
      return { name: activityType, sessionType: 'strength' };
    default:
      return { name: activityType, sessionType: 'cardio' };
  }
}

function durationMinutes(start: string, end: string): number {
  const ms = new Date(end).getTime() - new Date(start).getTime();
  return Number.isFinite(ms) && ms > 0 ? Math.round(ms / 60000) : 0;
}

/** Map a native workout onto the app's HealthWorkout (incl. Phase 12 parameters). */
export function mapWorkout(w: NativeWorkout): HealthWorkout {
  const { name, sessionType } = mapHealthKitType(w.activityType);
  const dur = durationMinutes(w.start, w.end);
  const parameters: Record<string, number> = { duration_minutes: dur };
  // Distance + time → average speed (km/h), the treadmill/run formula input.
  if (w.totalDistanceMeters && w.totalDistanceMeters > 0 && dur > 0) {
    parameters.speed_kmh = Math.round((w.totalDistanceMeters / 1000 / (dur / 60)) * 10) / 10;
  }
  return {
    uuid: w.uuid,
    type: name,
    sessionType,
    start: w.start,
    end: w.end,
    durationMinutes: dur,
    calories: w.totalEnergyBurnedKcal ?? 0,
    parameters,
  };
}

// --- Sync service -------------------------------------------------------------

/** HealthSyncService: reads workouts and returns the ones not already imported
 *  (deduped by HealthKit UUID), ready to POST as gym sessions. */
export const healthSync = {
  /** New (not-yet-imported) workouts in [start, end]. Empty when unavailable. */
  async planImport(start: Date, end: Date, seenUuids: Set<string>): Promise<HealthWorkout[]> {
    const workouts = await readWorkouts(start, end);
    return dedupeWorkouts(workouts, seenUuids);
  },
};

/** Filter out workouts whose UUID has already been imported. */
export function dedupeWorkouts(workouts: HealthWorkout[], seenUuids: Set<string>): HealthWorkout[] {
  const out: HealthWorkout[] = [];
  const seenThisBatch = new Set<string>();
  for (const w of workouts) {
    if (!w.uuid || seenUuids.has(w.uuid) || seenThisBatch.has(w.uuid)) continue;
    seenThisBatch.add(w.uuid);
    out.push(w);
  }
  return out;
}
