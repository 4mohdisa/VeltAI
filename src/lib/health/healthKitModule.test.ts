// Row 11 · The HealthKit adapter over a mocked @kingstinct/react-native-healthkit:
// each read maps onto the app's types, a failure reads as no data, the permission
// request asks to read the five types and to share nothing, and the real provider
// is picked only when the setting is on and HealthKit is available. Fixtures only.
import { useSettingsStore } from '@/lib/settings/store';
import { addDays, fromIso, isoDate } from '@/lib/date/localDate';

import { __setNativeModule } from './appleHealth';
import { appleHealthProvider } from './appleHealthProvider';
import { connectHealthKit, healthKitModule } from './healthKitModule';
import { getHealthProvider } from './index';
import { mockHealthProvider } from './mockProvider';

const mockHK = {
  isHealthDataAvailable: jest.fn(() => true),
  requestAuthorization: jest.fn(async (_: unknown) => true),
  queryStatisticsForQuantity: jest.fn(async (..._: unknown[]): Promise<object> => ({ sources: [] })),
  queryQuantitySamples: jest.fn(async (..._: unknown[]): Promise<object[]> => []),
  queryWorkoutSamples: jest.fn(async (..._: unknown[]): Promise<object[]> => []),
};

jest.mock('@kingstinct/react-native-healthkit', () => ({
  isHealthDataAvailable: () => mockHK.isHealthDataAvailable(),
  requestAuthorization: (arg: unknown) => mockHK.requestAuthorization(arg),
  queryStatisticsForQuantity: (...args: unknown[]) => mockHK.queryStatisticsForQuantity(...args),
  queryQuantitySamples: (...args: unknown[]) => mockHK.queryQuantitySamples(...args),
  queryWorkoutSamples: (...args: unknown[]) => mockHK.queryWorkoutSamples(...args),
  WorkoutActivityType: { running: 37, 37: 'running', traditionalStrengthTraining: 50, 50: 'traditionalStrengthTraining' },
}));

const DAY = new Date(2026, 10, 27, 15, 30);
const RANGE = { start: new Date('2026-11-20T00:00:00Z'), end: new Date('2026-11-27T23:59:59Z') };
const sums: Record<string, { quantity: number; unit: string }> = {
  HKQuantityTypeIdentifierStepCount: { quantity: 8421, unit: 'count' },
  HKQuantityTypeIdentifierActiveEnergyBurned: { quantity: 512, unit: 'kcal' },
};
const dispose = jest.fn();
const RUN = {
  uuid: 'w1',
  workoutActivityType: 37,
  startDate: new Date('2026-11-26T06:00:00Z'),
  endDate: new Date('2026-11-26T06:30:00Z'),
  totalEnergyBurned: { quantity: 1297.04, unit: 'kJ' },
  totalDistance: { quantity: 5, unit: 'km' },
  dispose,
};
const LIFT = { ...RUN, uuid: 'w2', workoutActivityType: 50, totalEnergyBurned: { quantity: 3, unit: 'furlong' }, totalDistance: undefined };

const readAll = () =>
  Promise.all([
    appleHealthProvider.readSteps(DAY),
    appleHealthProvider.readActiveEnergy(DAY),
    appleHealthProvider.readBodyMass(RANGE),
    appleHealthProvider.readWorkouts(RANGE),
  ]);

beforeEach(() => {
  jest.clearAllMocks();
  mockHK.isHealthDataAvailable.mockImplementation(() => true);
  mockHK.requestAuthorization.mockImplementation(async () => true);
  mockHK.queryStatisticsForQuantity.mockImplementation(async (id) => ({ sources: [], sumQuantity: sums[id as string] }));
  mockHK.queryQuantitySamples.mockImplementation(async () => [{ startDate: new Date('2026-11-25T07:00:00Z'), quantity: 72.4, unit: 'kg' }]);
  mockHK.queryWorkoutSamples.mockImplementation(async () => [RUN, LIFT]);
  appleHealthProvider.resetRequested();
  useSettingsStore.getState().reset();
  connectHealthKit();
});

afterEach(() => __setNativeModule(null));

test('each read maps onto the app types, in kcal, kg and metres, over the right dates', async () => {
  const [steps, energy, weights, workouts] = await readAll();
  expect([steps, energy, weights]).toEqual([8421, 512, [{ at: '2026-11-25T07:00:00.000Z', kg: 72.4 }]]);
  expect(workouts).toEqual([
    expect.objectContaining({ uuid: 'w1', type: 'Running', sessionType: 'cardio', durationMinutes: 30, calories: 310, parameters: { duration_minutes: 30, speed_kmh: 10 } }),
    expect.objectContaining({ uuid: 'w2', sessionType: 'strength', calories: 0, parameters: { duration_minutes: 30 } }),
  ]);
  expect(dispose).toHaveBeenCalledTimes(2);

  const day = { startDate: fromIso(isoDate(DAY)), endDate: fromIso(addDays(isoDate(DAY), 1)) };
  expect(mockHK.queryStatisticsForQuantity).toHaveBeenCalledWith('HKQuantityTypeIdentifierStepCount', ['cumulativeSum'], { filter: { date: day }, unit: 'count' });
  expect(mockHK.queryStatisticsForQuantity).toHaveBeenCalledWith('HKQuantityTypeIdentifierActiveEnergyBurned', ['cumulativeSum'], { filter: { date: day }, unit: 'kcal' });
  const range = { filter: { date: { startDate: RANGE.start, endDate: RANGE.end } } };
  expect(mockHK.queryQuantitySamples).toHaveBeenCalledWith('HKQuantityTypeIdentifierBodyMass', { limit: 0, unit: 'kg', ...range });
  expect(mockHK.queryWorkoutSamples).toHaveBeenCalledWith({ limit: 0, ...range });
});

test('a HealthKit failure reads as no data, and a failed request leaves nothing requested', async () => {
  const fail = async () => {
    throw new Error('HealthKit');
  };
  mockHK.queryStatisticsForQuantity.mockImplementation(fail);
  mockHK.queryQuantitySamples.mockImplementation(fail);
  mockHK.queryWorkoutSamples.mockImplementation(fail);
  mockHK.requestAuthorization.mockImplementation(fail);
  mockHK.isHealthDataAvailable.mockImplementation(() => {
    throw new Error('no native module');
  });
  expect(await readAll()).toEqual([null, null, null, null]);
  expect(await appleHealthProvider.requestRead(['bodyMass'])).toEqual({ bodyMass: 'not_determined' });
  expect(healthKitModule.isAvailable()).toBe(false);
});

test('the permission request asks to read exactly the five types and to share nothing', async () => {
  await appleHealthProvider.requestRead(['steps']);
  expect(mockHK.requestAuthorization).toHaveBeenCalledTimes(1);
  expect(mockHK.requestAuthorization).toHaveBeenCalledWith({
    toRead: [
      'HKQuantityTypeIdentifierStepCount',
      'HKQuantityTypeIdentifierActiveEnergyBurned',
      'HKQuantityTypeIdentifierBodyMass',
      'HKWorkoutTypeIdentifier',
      'HKQuantityTypeIdentifierDistanceWalkingRunning',
    ],
  });
});

test.each([
  [false, true, 'the mock'],
  [true, false, 'the mock'],
  [true, true, 'HealthKit'],
])('setting on %s, HealthKit available %s: getHealthProvider picks %s', (enabled, available, picked) => {
  mockHK.isHealthDataAvailable.mockImplementation(() => available);
  useSettingsStore.getState().setAppleHealthEnabled(enabled);
  expect(getHealthProvider()).toBe(picked === 'HealthKit' ? appleHealthProvider : mockHealthProvider);
});
