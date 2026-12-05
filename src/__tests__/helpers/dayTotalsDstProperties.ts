// Day totals across daylight saving, shared by the dayTotalsDst property files so each runs
// them in its own zone. Nothing here sets a time zone: the calling file names it in its
// docblock, since Date keeps the zone a test file starts in. A food is filed under the local
// day of the moment it is logged (isoDate in src/lib/date/localDate.ts) and summed per day by
// the food store (logMeal and recompute in src/lib/data/foodStore.ts); Intl's calendar for
// the zone is the oracle. The app has no meal streak (the gym streak is the server's, see
// streakDayBoundary.properties.test.ts), so the run of logged days is walked with addDays,
// as every day list in the app is.
import { addDays, isoDate } from '@/lib/date/localDate';
import { useFoodStore } from '@/lib/data/foodStore';
import { pickFrom, type Pick } from './seededPick';

const RUNS = 200;
const SEEDS = [1495, 2495];
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
/** Adelaide's daylight saving Sundays: back to 25 hours in April, 23 in October. */
const DST_DAYS = ['2026-04-05', '2026-10-04', '2027-04-04', '2027-10-03'];
const WEEK_MINUTES = [...Array(7 * 24 * 60).keys()];

/** The zone's calendar day of an instant, from Intl rather than the code under test. */
const oracleDay = (zone: string, at: number) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);

/** An instant within three days either side of a DST Sunday, to the minute. */
const instant = (pick: Pick) => Date.parse(`${pick(DST_DAYS)}T00:00:00Z`) + pick(WEEK_MINUTES) * MINUTE - 3 * DAY;

/** Logs entries at seeded instants, each on the local day of its moment. */
function logAll(pick: Pick): { day: string; id: string; calories: number }[] {
  return Array.from({ length: pick([1, 5, 20, 60]) }, () => {
    const day = isoDate(new Date(instant(pick)));
    const calories = pick([0, 1, 55, 120, 480, 999]);
    const item = { name: 'Entry', quantityG: 100, calories, protein: 0, carbs: 0, fat: 0 };
    const id = useFoodStore.getState().logMeal(pick(['Breakfast', 'Lunch', 'Dinner', 'Snacks'] as const), item, 'manual', false, day);
    return { day, id, calories };
  });
}

export function dayTotalsDstProperties(zone: string): void {
  test('the test runs in the zone it names', () => {
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(zone);
  });

  test.each(SEEDS)('seed %i: an instant is filed under the day the zone calendar gives it', (seed) => {
    const pick = pickFrom(seed);
    for (let run = 0; run < RUNS; run++) {
      const at = instant(pick);
      expect({ at, day: isoDate(new Date(at)) }).toEqual({ at, day: oracleDay(zone, at) });
    }
  });

  test.each(SEEDS)('seed %i: each entry is on one day only, and each day totals its entries', (seed) => {
    const pick = pickFrom(seed);
    for (let run = 0; run < RUNS; run++) {
      useFoodStore.getState().reset();
      const entries = logAll(pick);
      const { byDate } = useFoodStore.getState();
      for (const e of entries) {
        const holding = Object.keys(byDate).filter((d) => byDate[d].some((m) => m.items.some((it) => it.id === e.id)));
        expect(holding).toEqual([e.day]);
      }
      for (const day of new Set(entries.map((e) => e.day))) {
        const total = byDate[day].reduce((sum, m) => sum + m.calories, 0);
        expect({ day, total }).toEqual({ day, total: entries.filter((e) => e.day === day).reduce((s, e) => s + e.calories, 0) });
      }
    }
  });

  test.each(SEEDS)('seed %i: a run of consecutive logged days steps over each DST Sunday once, with no gap', (seed) => {
    const pick = pickFrom(seed);
    for (let run = 0; run < RUNS; run++) {
      const last = oracleDay(zone, instant(pick));
      const length = pick([1, 2, 3, 5, 8]);
      // The oracle steps calendar dates in UTC, where every day is 24 hours.
      const expected = Array.from({ length }, (_, i) => new Date(Date.parse(`${last}T00:00:00Z`) - i * DAY).toISOString().slice(0, 10));
      const walked = Array.from({ length }, (_, i) => addDays(last, -i));
      expect({ last, walked }).toEqual({ last, walked: expected });
      expect(new Set(walked).size).toBe(length);
    }
  });
}
