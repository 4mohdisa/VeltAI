// Row 11 · The one way the app reaches Health data.
import { useSettingsStore } from '@/lib/settings/store';

import { appleHealthProvider } from './appleHealthProvider';
import { mockHealthProvider } from './mockProvider';
import { HEALTH_KINDS, type HealthProvider } from './types';

export type { BodyMassSample, HealthAuthorization, HealthKind, HealthProvider, HealthRange } from './types';

/** HealthKit only while appleHealthEnabled is on and the native module is available;
 *  the mock otherwise (tests, the Simulator, and builds without the module). */
export function getHealthProvider(): HealthProvider {
  return providerFor(useSettingsStore.getState().appleHealthEnabled);
}

function providerFor(enabled: boolean): HealthProvider {
  return enabled && appleHealthProvider.isAvailable() ? appleHealthProvider : mockHealthProvider;
}

/** The Settings switch. On asks to read every kind first and only then turns the
 *  setting on, so Health reads that follow the setting run after the answer. Off
 *  turns it off and forgets what was asked. */
export async function setAppleHealth(enabled: boolean): Promise<void> {
  const { setAppleHealthEnabled } = useSettingsStore.getState();
  if (!enabled) {
    setAppleHealthEnabled(false);
    appleHealthProvider.resetRequested();
    return;
  }
  await providerFor(true).requestRead(HEALTH_KINDS);
  setAppleHealthEnabled(true);
}
