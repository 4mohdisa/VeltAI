// Row 11 · getHealthProvider picks HealthKit only when the Apple Health setting is on
// and the native module is present; otherwise the mock.
import { useSettingsStore } from '@/lib/settings/store';

import { __setNativeModule, type NativeHealthModule } from './appleHealth';
import { appleHealthProvider } from './appleHealthProvider';
import { getHealthProvider } from './index';
import { mockHealthProvider } from './mockProvider';

const fakeNative: NativeHealthModule = {
  isAvailable: () => true,
  requestPermissions: async () => true,
  getSteps: async () => 0,
  getActiveEnergy: async () => 0,
  getBodyMass: async () => [],
  getWorkouts: async () => [],
};

afterEach(() => {
  __setNativeModule(null);
  useSettingsStore.getState().reset();
});

test('the setting off returns the mock, even with the native module present', () => {
  __setNativeModule(fakeNative);
  expect(useSettingsStore.getState().appleHealthEnabled).toBe(false);
  expect(getHealthProvider()).toBe(mockHealthProvider);
});

test('the setting on without the native module returns the mock', () => {
  useSettingsStore.getState().setAppleHealthEnabled(true);
  expect(getHealthProvider()).toBe(mockHealthProvider);
});

test('the setting on with the native module present returns the HealthKit provider', () => {
  useSettingsStore.getState().setAppleHealthEnabled(true);
  __setNativeModule(fakeNative);
  expect(getHealthProvider()).toBe(appleHealthProvider);
});
