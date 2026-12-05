/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide"}
 */
// Row 31, round 1495: day totals across Adelaide's 2026 and 2027 daylight saving Sundays
// (helpers/dayTotalsDstProperties.ts), in Adelaide (UTC+9:30, +10:30 in summer).
import { dayTotalsDstProperties } from './helpers/dayTotalsDstProperties';

dayTotalsDstProperties('Australia/Adelaide');
