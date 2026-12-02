// PHASE4_ROWS.md row 31, hunt round 971: property tests on quiet hours
// (src/lib/notifications/schedule.ts) on the daylight saving days of three zones. Quiet is
// start inclusive, end exclusive, wrapping past midnight (types.ts). The wall clock
// minutes a day really has are found by stepping through its instants, so a time skipped
// by spring forward is judged where it fires: the first minute after the gap.
import { scheduleNotifications, wallClock } from '@/lib/notifications/schedule';
import type { LocalMinutes, MealLogTimes, NotificationSettings, QuietHours } from '@/lib/notifications/types';
import { pickFrom, type Pick } from './helpers/seededPick';

const DAY_MIN = 24 * 60;
const MINUTE = 60_000;
const RUNS = 150;
const SEEDS = [1, 971, 20261203];

/** Spring forward, then fall back, in 2026. */
const DST_DAYS: Record<string, [string, string]> = {
  'America/New_York': ['2026-03-08', '2026-11-01'],
  'Europe/London': ['2026-03-29', '2026-10-25'],
  'Australia/Adelaide': ['2026-10-04', '2026-04-05'],
};
const CASES = Object.entries(DST_DAYS).flatMap(([zone, days]) => days.map((day) => [zone, day] as const));

/** The quiet hours steppers move in 15 minutes; logged meal times are any minute, often at night. */
const QUARTERS = Array.from({ length: DAY_MIN / 15 }, (_, i) => i * 15);
const ANY_MINUTE = Array.from({ length: DAY_MIN }, (_, i) => i);
const NIGHT = Array.from({ length: 5 * 60 }, (_, i) => i);
const HOURS_AROUND = Array.from({ length: 72 * 60 / 7 }, (_, i) => i * 7 * MINUTE);

const isQuiet = (q: QuietHours, min: LocalMinutes) =>
  q.start <= q.end ? min >= q.start && min < q.end : min >= q.start || min < q.end;

const dateOf = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
};
const isoOf = (w: { y: number; m: number; d: number }) =>
  `${w.y}-${String(w.m).padStart(2, '0')}-${String(w.d).padStart(2, '0')}`;

/** Every wall clock minute `day` has in `zone`. */
function minutesOf(day: string, zone: string): Set<LocalMinutes> {
  const { y, m, d } = dateOf(day);
  const from = Date.UTC(y, m - 1, d) - 15 * 3_600_000;
  const out = new Set<LocalMinutes>();
  for (let t = from; t < from + 48 * 3_600_000; t += MINUTE) {
    const w = wallClock(t, zone);
    if (isoOf(w) === day) out.add(w.min);
  }
  return out;
}

/** Where a time asked for on `day` fires: itself, or the first minute after a gap. */
function firesAt(min: LocalMinutes, existing: Set<LocalMinutes>): LocalMinutes {
  let m = min;
  while (!existing.has(m)) m += 1;
  return m;
}

const anyQuiet = (pick: Pick): QuietHours => {
  const start = pick(QUARTERS);
  const end = pick(QUARTERS.filter((q) => q !== start));
  return { start, end };
};

const allOn = (quietHours: QuietHours): NotificationSettings => ({
  enabled: { meal_reminder: true, workout_reminder: true, streak_at_risk: true, weekly_summary: true },
  quietHours,
  promotionalOptIn: true,
});

test('regression: a meal reminder skipped forward by spring forward into quiet hours is dropped', () => {
  // London, 29 March 2026: 01:00 to 02:00 does not exist, so 01:30 would fire at 02:00.
  const quiet = { start: 105, end: 495 };
  const meals = { ...allOn(quiet), enabled: { meal_reminder: true, workout_reminder: false, streak_at_risk: false, weekly_summary: false } };
  const list = scheduleNotifications(new Date(Date.UTC(2026, 2, 28, 12)), 'Europe/London', meals, { Breakfast: [90, 90, 90] });
  expect(list.filter((n) => n.slot === 'Breakfast' && isoOf(wallClock(n.fireAt.getTime(), 'Europe/London')) === '2026-03-29')).toEqual([]);
});

test('regression: a reminder moved to a quiet hours end that spring forward skips fires at the first minute after the gap', () => {
  // New York, 8 March 2026: 02:00 EST jumps to 03:00 EDT, so the 02:30 end does not exist that day.
  // Quiet 16:00 to 02:30 moves Saturday's 17:00 workout to 02:30 on the 8th, which fires at 03:00 EDT.
  // The next day has no gap: Sunday's workout and weekly summary move to 02:30 EDT on the 9th.
  const deferred = { ...allOn({ start: 16 * 60, end: 2 * 60 + 30 }), enabled: { meal_reminder: false, workout_reminder: true, streak_at_risk: false, weekly_summary: true }, promotionalOptIn: false };
  const list = scheduleNotifications(new Date('2026-03-07T17:00:00Z'), 'America/New_York', deferred, {});
  expect(list.map((n) => [n.category, n.fireAt.toISOString()])).toEqual([
    ['workout_reminder', '2026-03-08T07:00:00.000Z'],
    ['workout_reminder', '2026-03-09T06:30:00.000Z'],
    ['weekly_summary', '2026-03-09T06:30:00.000Z'],
  ]);
});

describe.each(SEEDS)('seed %i', (seed) => {
  test.each(CASES)('%s on %s: no reminder fires inside quiet hours, and none twice', (zone, day) => {
    const pick = pickFrom(seed);
    const { y, m, d } = dateOf(day);
    for (let i = 0; i < RUNS; i++) {
      const quiet = anyQuiet(pick);
      const logs: MealLogTimes = {
        Breakfast: [pick(NIGHT), pick(NIGHT), pick(NIGHT)],
        Dinner: [pick(ANY_MINUTE), pick(ANY_MINUTE), pick(ANY_MINUTE)],
      };
      const now = new Date(Date.UTC(y, m - 1, d) - 36 * 3_600_000 + pick(HOURS_AROUND));
      const list = scheduleNotifications(now, zone, allOn(quiet), logs);

      for (const n of list) {
        expect(n.fireAt.getTime()).toBeGreaterThan(now.getTime());
        const at = wallClock(n.fireAt.getTime(), zone).min;
        expect({ quiet, category: n.category, at, isQuiet: isQuiet(quiet, at) }).toEqual({ quiet, category: n.category, at, isQuiet: false });
      }
      const keys = list.map((n) => `${n.category}.${n.slot ?? ''}.${n.fireAt.getTime()}`);
      expect(new Set(keys).size).toBe(keys.length);
      expect(list.map((n) => n.fireAt.getTime())).toEqual([...list.map((n) => n.fireAt.getTime())].sort((a, b) => a - b));
    }
  });

  test.each(CASES)('%s on %s: a meal reminder is dropped exactly when it would fire inside quiet hours', (zone, day) => {
    const pick = pickFrom(seed);
    const existing = minutesOf(day, zone);
    const { y, m, d } = dateOf(day);
    // The evening before in the zone (UTC noon is 22:30 in Adelaide), so `day` is tomorrow.
    const now = new Date(Date.UTC(y, m - 1, d - 1, 12));
    for (let i = 0; i < RUNS; i++) {
      const quiet = anyQuiet(pick);
      const near = [quiet.start, quiet.start - 1, quiet.end, quiet.end - 1].map((v) => (v + DAY_MIN) % DAY_MIN);
      const asked = pick([...near, pick(NIGHT), pick(ANY_MINUTE)]);
      const settings = { ...allOn(quiet), enabled: { meal_reminder: true, workout_reminder: false, streak_at_risk: false, weekly_summary: false }, promotionalOptIn: false };
      const breakfasts = scheduleNotifications(now, zone, settings, { Breakfast: [asked, asked, asked] })
        .filter((n) => n.slot === 'Breakfast')
        .map((n) => wallClock(n.fireAt.getTime(), zone))
        .filter((w) => isoOf(w) === day);

      const fires = firesAt(asked, existing);
      expect({ quiet, asked, breakfasts: breakfasts.map((w) => w.min) }).toEqual({
        quiet,
        asked,
        breakfasts: isQuiet(quiet, fires) ? [] : [fires],
      });
    }
  });
});
