/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide"}
 */
// PHASE4_ROWS.md row 31, hunt round 1114: property tests on the streak the app keeps in
// the gym store (src/lib/data/gymStore.ts), driven through its own actions and the
// server read (streakFromApi), in Australia/Adelaide. The streak count itself is the
// server's; the app counts today in once, takes back a refused log and spends a freeze.
// streakDayBoundary.properties.test.ts covers the day keys and the month view; the
// daylight saving properties are shared with streakProperties.newYork.test.ts.
import type { GymStreak } from '@/lib/api';
import { addDays, fromIso } from '@/lib/data/foodDays';
import { useGymStore } from '@/lib/data/gymStore';
import { streakFromApi, todayISO } from '@/lib/data/mappers';
import { shiftISO } from '@/lib/data/energyRange';
import { pickFrom, type Pick } from './helpers/seededPick';
import { anyTimeOn, COUNTS, counts, start, streakDstProperties, streakOf } from './helpers/streakDstProperties';

const SEED = 1114;
const RUNS = 300;
const OFFSETS = Array.from({ length: 4000 }, (_, i) => i - 2000);

/** Adelaide's 2026 daylight saving days: back to 25 hours in April, 23 in October. */
const DST_DAYS = ['2026-04-05', '2026-10-04'];

const anyDay = (pick: Pick) => shiftISO('2026-12-03', pick(OFFSETS));
const at = (day: string, hours: number, minutes: number) => new Date(fromIso(day).setHours(hours, minutes)).getTime();

const serverRow = (pick: Pick): GymStreak => {
  const current_streak = pick(COUNTS);
  return {
    current_streak,
    longest_streak: current_streak + pick(COUNTS),
    total_days: current_streak + pick(COUNTS),
    last_gym_date: pick([null, todayISO(), addDays(todayISO(), -1)]),
    freeze_used: pick([true, false]),
    last_freeze_date: null,
  };
};

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

test('no mix of logs, take-backs, freezes, server reads and passing days makes a count negative', () => {
  const pick = pickFrom(SEED);
  for (let i = 0; i < RUNS; i++) {
    let day = anyDay(pick);
    jest.setSystemTime(anyTimeOn(pick, day));
    start(streakOf(pick));
    for (let step = 0; step < 12; step++) {
      const action = pick(['log', 'remove', 'freeze', 'server', 'nextDay'] as const);
      if (action === 'log') useGymStore.getState().logGymSession({ durationMin: pick([null, 30]) });
      if (action === 'remove') {
        const session = useGymStore.getState().sessions[0];
        if (session?.day) useGymStore.getState().removeSession(session.id, session.day, false);
      }
      if (action === 'freeze') useGymStore.getState().applyFreeze(pick([0, 1]));
      if (action === 'server') useGymStore.setState({ streak: streakFromApi(serverRow(pick)) });
      if (action === 'nextDay') {
        day = addDays(day, 1);
        jest.setSystemTime(anyTimeOn(pick, day));
      }
      for (const n of Object.values(counts())) expect(n).toBeGreaterThanOrEqual(0);
    }
  }
});

test('logging a session today never lowers the streak, however often it is logged', () => {
  const pick = pickFrom(SEED);
  for (let i = 0; i < RUNS; i++) {
    const day = anyDay(pick);
    jest.setSystemTime(anyTimeOn(pick, day));
    start(pick([true, false]) ? streakOf(pick) : streakFromApi(serverRow(pick)));
    for (let k = pick([1, 2, 5]); k > 0; k--) {
      const before = counts();
      useGymStore.getState().logGymSession();
      const after = counts();
      expect(after.current).toBeGreaterThanOrEqual(before.current);
      expect(after.longest).toBeGreaterThanOrEqual(before.longest);
      expect(after.totalGymDays).toBeGreaterThanOrEqual(before.totalGymDays);
      expect(after.longest).toBeGreaterThanOrEqual(after.current);
    }
    expect(useGymStore.getState().streak.gymLoggedToday).toBe(true);
  }
});

test('23:30 and 00:30 on consecutive local days are two days', () => {
  const pick = pickFrom(SEED);
  for (let i = 0; i < RUNS; i++) {
    const day = anyDay(pick);
    start(streakOf(pick));
    const before = counts();
    jest.setSystemTime(at(day, 23, 30));
    useGymStore.getState().logGymSession();
    jest.setSystemTime(at(addDays(day, 1), 0, 30));
    useGymStore.getState().logGymSession();
    expect(useGymStore.getState().loggedDays.map((d) => d.date)).toEqual([day, addDays(day, 1)]);
    expect(counts().current).toBe(before.current + 2);
    expect(counts().totalGymDays).toBe(before.totalGymDays + 2);
  }
});

test('a missed day covered by a freeze keeps the streak going on the next log', () => {
  const pick = pickFrom(SEED);
  for (let i = 0; i < RUNS; i++) {
    const missed = anyDay(pick);
    start({ ...streakOf(pick, addDays(missed, -1)), freezesAvailable: 1 });
    const before = counts();
    jest.setSystemTime(anyTimeOn(pick, missed));
    for (let k = pick([1, 2, 3]); k > 0; k--) useGymStore.getState().applyFreeze(0);
    expect(useGymStore.getState().frozenDates).toEqual([missed]);
    expect(counts().freezesAvailable).toBe(0);
    expect(counts().current).toBe(before.current);

    jest.setSystemTime(anyTimeOn(pick, addDays(missed, 1)));
    useGymStore.getState().logGymSession();
    expect(counts().current).toBe(before.current + 1);
    expect(useGymStore.getState().streak.lastGymDate).toBe(addDays(missed, 1));
  }
});

streakDstProperties({ seed: SEED, runs: RUNS, dstDays: DST_DAYS });
