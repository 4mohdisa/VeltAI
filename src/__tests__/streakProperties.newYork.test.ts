/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "America/New_York"}
 */
// PHASE4_ROWS.md row 31, hunt round 1115: the gym store streak's daylight saving
// properties (helpers/streakDstProperties.ts) in America/New_York, where the clocks
// change on other days and in the other direction from Adelaide's.
import { streakDstProperties } from './helpers/streakDstProperties';

/** New York's 2026 daylight saving days: spring forward to 23 hours, fall back to 25. */
const DST_DAYS = ['2026-03-08', '2026-11-01'];

streakDstProperties({ seed: 1114, runs: 300, dstDays: DST_DAYS });
