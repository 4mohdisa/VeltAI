// Row 11 · The real Health provider against a fake native module: each metric maps
// through, a native error reads as null, and availability follows the module.
import { addDays, fromIso, isoDate } from '@/lib/date/localDate';

import { __setNativeModule, type NativeHealthModule, type NativeWorkout } from './appleHealth';
import { appleHealthProvider as health } from './appleHealthProvider';

const DAY = new Date(2026, 10, 27, 15, 30);
const RANGE = { start: new Date('2026-11-20T00:00:00Z'), end: new Date('2026-11-27T23:59:59Z') };
const WEIGHT = { at: '2026-11-25T07:00:00Z', kg: 72.4 };
const RUN: NativeWorkout = {
  uuid: 'w1',
  activityType: 'Running',
  start: '2026-11-26T06:00:00Z',
  end: '2026-11-26T06:30:00Z',
  totalEnergyBurnedKcal: 310,
  totalDistanceMeters: 5000,
};

function fakeNative(overrides: Partial<NativeHealthModule> = {}): NativeHealthModule {
  return {
    isAvailable: () => true,
    requestPermissions: async () => true,
    getSteps: async () => 8421,
    getActiveEnergy: async () => 512,
    getBodyMass: async () => [WEIGHT],
    getWorkouts: async () => [RUN],
    ...overrides,
  };
}

const readAll = () =>
  Promise.all([health.readSteps(DAY), health.readActiveEnergy(DAY), health.readBodyMass(RANGE), health.readWorkouts(RANGE)]);

afterEach(() => __setNativeModule(null));

test('isAvailable is false without the native module and true with it', () => {
  expect(health.isAvailable()).toBe(false);
  __setNativeModule(fakeNative());
  expect(health.isAvailable()).toBe(true);
});

test('each metric maps through from the native module', async () => {
  const getSteps = jest.fn(async () => 8421);
  __setNativeModule(fakeNative({ getSteps }));
  expect(await readAll()).toEqual([
    8421,
    512,
    [WEIGHT],
    [
      {
        uuid: 'w1',
        type: 'Running',
        sessionType: 'cardio',
        start: RUN.start,
        end: RUN.end,
        durationMinutes: 30,
        calories: 310,
        parameters: { duration_minutes: 30, speed_kmh: 10 },
      },
    ],
  ]);
  expect(getSteps).toHaveBeenCalledWith(fromIso(isoDate(DAY)), fromIso(addDays(isoDate(DAY), 1)));
});

test('zero totals and empty lists read as null', async () => {
  __setNativeModule(fakeNative({ getSteps: async () => 0, getActiveEnergy: async () => 0, getBodyMass: async () => [], getWorkouts: async () => [] }));
  expect(await readAll()).toEqual([null, null, null, null]);
});

test('a native error reads as null instead of throwing', async () => {
  const fail = async (): Promise<never> => {
    throw new Error('HealthKit');
  };
  __setNativeModule(fakeNative({ getSteps: fail, getActiveEnergy: fail, getBodyMass: fail, getWorkouts: fail, requestPermissions: fail }));
  expect(await readAll()).toEqual([null, null, null, null]);
  expect(await health.requestRead(['steps'])).toEqual({ steps: 'not_determined' });
});

test('without the module nothing is read, then a shown sheet marks every kind requested', async () => {
  expect(await readAll()).toEqual([null, null, null, null]);
  expect(await health.requestRead(['bodyMass'])).toEqual({ bodyMass: 'not_determined' });
  __setNativeModule(fakeNative());
  expect(await health.requestRead(['bodyMass'])).toEqual({ bodyMass: 'requested' });
  expect(await health.getAuthorization('steps')).toBe('requested');
});
