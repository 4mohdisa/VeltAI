// PHASE4_ROWS.md row 31, hunt round 1200: property tests on quiet hours on an ordinary day
// (src/lib/notifications/schedule.ts), alongside the daylight saving ones in
// quietHoursDst.test.ts. A meal reminder is dropped in quiet hours, so whether it fires
// shows whether its minute is quiet. The oracle walks the window minute by minute from its
// start to its end, past midnight when it wraps, so it shares no comparison with the app.
import { scheduleNotifications, wallClock } from '@/lib/notifications/schedule';
import type { LocalMinutes, NotificationSettings, QuietHours } from '@/lib/notifications/types';
import { pickFrom, type Pick } from './helpers/seededPick';

const DAY_MIN = 24 * 60;
const RUNS = 300;
const SEEDS = [1, 1200, 20261204];
/** No daylight saving in either, and Kolkata is off the hour. */
const ZONES = ['UTC', 'Asia/Kolkata'];
const DAY = { y: 2026, m: 6, d: 10 };

/** What the quiet hours steppers can set: every hour, at 0, 15, 30 or 45 minutes. */
const QUARTERS = Array.from({ length: 24 }, (_, h) => [0, 15, 30, 45].map((m) => h * 60 + m)).flat();
const ANY_MINUTE = Array.from({ length: DAY_MIN }, (_, i) => i);

/** Every minute from start up to, not including, end, going past midnight when needed. */
function windowMinutes({ start, end }: QuietHours): Set<LocalMinutes> {
  const out = new Set<LocalMinutes>();
  for (let m = start; m !== end; m = (m + 1) % DAY_MIN) out.add(m);
  return out;
}

/** Half the windows cross midnight (start after end), half do not. */
function anyWindow(pick: Pick, crossing: boolean): QuietHours {
  const start = pick(crossing ? QUARTERS.slice(1) : QUARTERS.slice(0, -1));
  const end = pick(QUARTERS.filter((q) => q !== start && q > start !== crossing));
  return { start, end };
}

/** A minute near an edge of the window, or any minute of the day. */
const anyAsked = (pick: Pick, q: QuietHours) =>
  pick([q.start, q.start - 1, q.end, q.end - 1, pick(ANY_MINUTE)].map((v) => (v + DAY_MIN) % DAY_MIN));

const mealsOnly = (quietHours: QuietHours): NotificationSettings => ({
  enabled: { meal_reminder: true, workout_reminder: false, streak_at_risk: false, weekly_summary: false },
  quietHours,
  promotionalOptIn: false,
});

/** Whether a breakfast reminder asked for `asked` fires on DAY in `zone`. */
function fires(zone: string, quiet: QuietHours, asked: LocalMinutes): boolean {
  // UTC noon the day before is still that day in both zones, so DAY is tomorrow.
  const now = new Date(Date.UTC(DAY.y, DAY.m - 1, DAY.d - 1, 12));
  return scheduleNotifications(now, zone, mealsOnly(quiet), { Breakfast: [asked, asked, asked] }).some((n) => {
    const w = wallClock(n.fireAt.getTime(), zone);
    return n.slot === 'Breakfast' && w.y === DAY.y && w.m === DAY.m && w.d === DAY.d && w.min === asked;
  });
}

describe.each(ZONES)('%s', (zone) => {
  describe.each(SEEDS)('seed %i', (seed) => {
    test.each([false, true])('crossing midnight %s: a reminder fires exactly when its minute is outside the window', (crossing) => {
      const pick = pickFrom(seed);
      for (let i = 0; i < RUNS; i++) {
        const quiet = anyWindow(pick, crossing);
        const asked = anyAsked(pick, quiet);
        expect({ quiet, asked, fires: fires(zone, quiet, asked) }).toEqual({
          quiet,
          asked,
          fires: !windowMinutes(quiet).has(asked),
        });
      }
    });

    test('a window that crosses midnight is quiet exactly where its mirror is not', () => {
      const pick = pickFrom(seed);
      for (let i = 0; i < RUNS; i++) {
        const quiet = anyWindow(pick, true);
        const mirror = { start: quiet.end, end: quiet.start };
        const asked = anyAsked(pick, quiet);
        expect({ quiet, asked, both: fires(zone, quiet, asked) && fires(zone, mirror, asked) }).toEqual({
          quiet,
          asked,
          both: false,
        });
        expect({ quiet, asked, either: fires(zone, quiet, asked) || fires(zone, mirror, asked) }).toEqual({
          quiet,
          asked,
          either: true,
        });
      }
    });
  });
});
