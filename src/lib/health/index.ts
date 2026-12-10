// Row 11 · The one way the app reaches Health data.
import { queueSession } from '@/lib/offline/queue';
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

/** Whether this build can read Apple Health: the native HealthKit module is present.
 *  The Apple Health switch is shown only then. */
export function isAppleHealthAvailable(): boolean {
  return appleHealthProvider.isAvailable();
}

/** Apple Health on Connected apps: unavailable in a build or on a device without
 *  HealthKit, otherwise connected while the setting is on. The setting turns on only
 *  after a successful request; iOS never says whether a read inside the sheet was
 *  denied, so such a denial still reads as connected, with no data. */
export type AppleHealthStatus = 'unavailable' | 'connected' | 'not_connected';

export function useAppleHealthStatus(): AppleHealthStatus {
  const enabled = useSettingsStore((s) => s.appleHealthEnabled);
  if (!isAppleHealthAvailable()) return 'unavailable';
  return enabled ? 'connected' : 'not_connected';
}

function providerFor(enabled: boolean): HealthProvider {
  return enabled && isAppleHealthAvailable() ? appleHealthProvider : mockHealthProvider;
}

/** The Settings switch. On asks to read every kind first and only then turns the
 *  setting on, so Health reads that follow the setting run after the answer. When
 *  the request fails or HealthKit refuses it, the setting stays off and this throws,
 *  so the caller shows its error. Off turns it off and forgets what was asked. An
 *  answer that comes after a sign out or a switch of account is no one's: the setting
 *  stays off and what was asked is forgotten, with no error. */
export async function setAppleHealth(enabled: boolean): Promise<void> {
  const { setAppleHealthEnabled } = useSettingsStore.getState();
  if (!enabled) {
    setAppleHealthEnabled(false);
    appleHealthProvider.resetRequested();
    return;
  }
  const session = queueSession();
  const status = await providerFor(true).requestRead(HEALTH_KINDS);
  if (queueSession() !== session) return appleHealthProvider.resetRequested();
  if (!HEALTH_KINDS.every((kind) => status[kind] === 'requested')) throw new Error('Apple Health permission request failed');
  setAppleHealthEnabled(true);
}
