// Row 11 · Health stays read only: the permission request asks for read types and
// nothing else, and the types module does not depend on the native service layer.
import { readFileSync } from 'fs';
import { join } from 'path';

import { __setNativeModule, requestPermissions, type NativeHealthModule } from './appleHealth';

afterEach(() => __setNativeModule(null));

test('the permission request asks only for read types, with no write list', async () => {
  const asked: unknown[][] = [];
  const native: NativeHealthModule = {
    isAvailable: () => true,
    requestPermissions: async (...args) => {
      asked.push(args);
      return true;
    },
    getSteps: async () => 0,
    getActiveEnergy: async () => 0,
    getBodyMass: async () => [],
    getWorkouts: async () => [],
  };
  __setNativeModule(native);
  await requestPermissions();
  expect(asked).toEqual([[['StepCount', 'ActiveEnergyBurned', 'BodyMass', 'Workout', 'DistanceWalkingRunning']]]);
});

test('the types module has no import from appleHealth', () => {
  const source = readFileSync(join(__dirname, 'types.ts'), 'utf8');
  expect(source).not.toMatch(/from\s+['"][^'"]*appleHealth['"]/);
});
