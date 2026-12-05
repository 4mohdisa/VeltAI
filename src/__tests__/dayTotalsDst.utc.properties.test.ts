/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "UTC"}
 */
// Row 31, round 1495: day totals across Adelaide's 2026 and 2027 daylight saving Sundays
// (helpers/dayTotalsDstProperties.ts), in UTC, which has no daylight saving, as a control.
import { dayTotalsDstProperties } from './helpers/dayTotalsDstProperties';

dayTotalsDstProperties('UTC');
