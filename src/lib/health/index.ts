// Row 11 · The one way the app reaches Health data.
import { useSettingsStore } from '@/lib/settings/store';

import { appleHealthProvider } from './appleHealthProvider';
import { mockHealthProvider } from './mockProvider';
import type { HealthProvider } from './types';

export type { BodyMassSample, HealthAuthorization, HealthKind, HealthProvider, HealthRange } from './types';

/** HealthKit only while appleHealthEnabled is on and the native module is available;
 *  the mock otherwise (tests, the Simulator, and builds without the module). */
export function getHealthProvider(): HealthProvider {
  return useSettingsStore.getState().appleHealthEnabled && appleHealthProvider.isAvailable()
    ? appleHealthProvider
    : mockHealthProvider;
}
