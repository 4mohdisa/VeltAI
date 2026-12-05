// The gym store streak fixtures and its daylight saving properties, shared by the
// streak property files so each can run them in its own zone. Nothing here sets a
// time zone: the calling file names it in its docblock.
import { addDays, fromIso } from '@/lib/date/localDate';
import { useGymStore, type Streak } from '@/lib/data/gymStore';
import { pickFrom, type Pick } from './seededPick';

const HOUR = 60 * 60 * 1000;
const SHARES = Array.from({ length: 1000 }, (_, i) => i / 1000);
export const COUNTS = [0, 1, 2, 13, 400];

const startOf = (day: string) => fromIso(day).getTime();
const lengthOf = (day: string) => startOf(addDays(day, 1)) - startOf(day);
export const anyTimeOn = (pick: Pick, day: string) => startOf(day) + Math.floor(pick(SHARES) * lengthOf(day));

export function start(streak: Streak) {
  useGymStore.setState({ streak, sessions: [], loggedDays: [], frozenDates: [] });
}

export const streakOf = (pick: Pick, lastGymDate?: string): Streak => {
  const current = pick(COUNTS);
  return {
    current,
    longest: current + pick(COUNTS),
    totalGymDays: current + pick(COUNTS),
    freezesAvailable: pick([0, 1]),
    gymLoggedToday: false,
    lastGymDate,
  };
};

export const counts = () => {
  const { current, longest, totalGymDays, freezesAvailable } = useGymStore.getState().streak;
  return { current, longest, totalGymDays, freezesAvailable };
};

/** On each daylight saving day of the zone the calling file runs in, a log on the day
 *  before, the day and the day after makes exactly three days, and a log every quarter
 *  hour of the day counts it once. */
export function streakDstProperties({ seed, runs, dstDays }: { seed: number; runs: number; dstDays: string[] }) {
  describe.each(dstDays)('daylight saving day %s', (dstDay) => {
    const days = [addDays(dstDay, -1), dstDay, addDays(dstDay, 1)];

    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    test('a log at any time of the day before, the day and the day after makes exactly three days', () => {
      const pick = pickFrom(seed);
      for (let i = 0; i < runs / 2; i++) {
        start(streakOf(pick));
        const before = counts();
        for (const day of days) {
          jest.setSystemTime(anyTimeOn(pick, day));
          useGymStore.getState().logGymSession();
        }
        expect(useGymStore.getState().loggedDays.map((d) => d.date)).toEqual(days);
        expect(counts().current).toBe(before.current + 3);
        expect(counts().totalGymDays).toBe(before.totalGymDays + 3);
      }
    });

    test('a log every quarter hour of the day counts it once', () => {
      start({ current: 0, longest: 0, totalGymDays: 0, freezesAvailable: 0, gymLoggedToday: false });
      for (let t = startOf(dstDay); t < startOf(addDays(dstDay, 1)); t += HOUR / 4) {
        jest.setSystemTime(t);
        useGymStore.getState().logGymSession();
      }
      expect(useGymStore.getState().loggedDays.map((d) => d.date)).toEqual([dstDay]);
      expect(counts().current).toBe(1);
    });
  });
}
