// Row 11 · The one way the app reaches Health data.
import { mockHealthProvider } from './mockProvider';
import type { HealthProvider } from './types';

export type { BodyMassSample, HealthAuthorization, HealthKind, HealthProvider, HealthRange } from './types';

/** The mock while appleHealthEnabled is off or the real provider is unavailable.
 *  ponytail: no real provider exists yet (appleHealth.isAvailable() is always false),
 *  so this is always the mock; pick by the flag once the real provider lands. */
export function getHealthProvider(): HealthProvider {
  return mockHealthProvider;
}
