/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide"}
 */
// PHASE4_ROWS.md row 31, hunt round 957: property tests on the day keys and the streak
// pieces the app computes itself, in Australia/Adelaide (UTC+9:30, +10:30 in summer).
// The streak count itself is the server's (backend/internal/gym); the app keys days
// (todayISO, isoDate, fromIso, addDays, shiftISO), counts today in once (countToday),
// spends a freeze on one day (applyFreeze) and draws the month (monthView).
import type { GymSession } from '@/lib/api';
import { shiftISO } from '@/lib/data/energyRange';
import { monthGrid } from '@/lib/data/foodDays';
import { addDays, fromIso, isoDate } from '@/lib/date/localDate';
import { monthView } from '@/lib/data/gymRange';
import { countToday, currentStreak, useGymStore, type Streak } from '@/lib/data/gymStore';
import { todayISO } from '@/lib/data/mappers';
import { pickFrom, type Pick } from './helpers/seededPick';

const SEEDS = [1, 957, 20261203];
const RUNS = 500;
const HOUR = 60 * 60 * 1000;
const OFFSETS = Array.from({ length: 4000 }, (_, i) => i - 2000);
const SHARES = Array.from({ length: 1000 }, (_, i) => i / 1000);
const YEARS = Array.from({ length: 13 }, (_, i) => 2024 + i);

/** A day within about five years of 3 December 2026. */
const anyDay = (pick: Pick) => shiftISO('2026-12-03', pick(OFFSETS));
const startOf = (day: string) => fromIso(day).getTime();
const lengthOf = (day: string) => startOf(addDays(day, 1)) - startOf(day);

/** The first Sunday of `month` (1-based) in `year`, as ISO. */
function firstSunday(year: number, month: number): string {
  const first = `${year}-${String(month).padStart(2, '0')}-01`;
  return addDays(first, (7 - fromIso(first).getDay()) % 7);
}

function shuffled<T>(pick: Pick, items: readonly T[]): T[] {
  const rest = [...items];
  const out: T[] = [];
  while (rest.length > 0) out.push(rest.splice(rest.indexOf(pick(rest)), 1)[0]);
  return out;
}

let n = 0;
const row = (date: string, duration_minutes: number | null): GymSession => ({
  id: `s${n++}`,
  user_id: 'u1',
  date,
  name: null,
  notes: null,
  duration_minutes,
  created_at: `${date}T08:00:00Z`,
});

const streakOf = (current: number): Streak => ({
  current,
  longest: current,
  totalGymDays: current,
  freezesAvailable: 1,
  gymLoggedToday: false,
});

afterEach(() => {
  jest.useRealTimers();
});

describe.each(SEEDS)('seed %i', (seed) => {
  test('every time of a day is keyed to that day, on the device clock and from a Date', () => {
    const pick = pickFrom(seed);
    jest.useFakeTimers();
    for (let i = 0; i < RUNS; i++) {
      const day = anyDay(pick);
      const at = startOf(day) + Math.floor(pick(SHARES) * lengthOf(day));
      jest.setSystemTime(at);
      expect(todayISO()).toBe(day);
      expect(isoDate(new Date(at))).toBe(day);
    }
  });

  test('the day changes at Adelaide midnight, never at UTC midnight', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const day = anyDay(pick);
      const midnight = new Date(startOf(day));
      expect([midnight.getHours(), midnight.getMinutes()]).toEqual([0, 0]);
      expect(isoDate(midnight)).toBe(day);
      expect(isoDate(new Date(midnight.getTime() - 1))).toBe(addDays(day, -1));
      // Adelaide is 9:30 or 10:30 ahead, so its midnight is the afternoon before in UTC.
      expect(midnight.toISOString().slice(0, 10)).toBe(addDays(day, -1));
    }
  });

  test('a step of n days and back lands on the same day, and matches the UTC step', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const day = anyDay(pick);
      const by = pick(OFFSETS);
      expect(addDays(day, by)).toBe(shiftISO(day, by));
      expect(addDays(addDays(day, by), -by)).toBe(day);
    }
  });

  test('the month calendar does not change when the same days arrive in another order', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS / 5; i++) {
      const today = anyDay(pick);
      const month = monthGrid(today).filter((d): d is string => d !== null);
      const server = Array.from({ length: pick([0, 3, 12, 40]) }, () => row(pick(month), pick([null, 20, 45, 90])));
      const local = [...new Set(Array.from({ length: pick([0, 2, 6]) }, () => pick(month)))].map((date) => ({
        date,
        minutes: pick([null, 30, 60]),
      }));
      const frozen = Array.from({ length: pick([0, 1, 4]) }, () => pick(month));
      const view = monthView(today, today, server, local, frozen);
      expect(monthView(today, today, shuffled(pick, server), shuffled(pick, local), shuffled(pick, frozen))).toEqual(view);
    }
  });

  test('today is counted in once however often it is logged, and not on the next day', () => {
    const pick = pickFrom(seed);
    jest.useFakeTimers();
    for (let i = 0; i < RUNS; i++) {
      const day = anyDay(pick);
      jest.setSystemTime(startOf(day) + Math.floor(pick(SHARES) * lengthOf(day)));
      const before = streakOf(pick([0, 1, 13, 400]));
      let streak = before;
      for (let k = pick([1, 2, 5]); k > 0; k--) streak = countToday(streak);
      expect(streak.current).toBe(before.current + 1);
      expect(streak.totalGymDays).toBe(before.totalGymDays + 1);
      expect(streak.lastGymDate).toBe(day);

      jest.setSystemTime(startOf(addDays(day, 1)));
      expect(currentStreak(streak).gymLoggedToday).toBe(false);
      expect(countToday(streak).current).toBe(before.current + 2);
    }
  });

  test('one freeze covers exactly the one missed day between two trained days', () => {
    const pick = pickFrom(seed);
    jest.useFakeTimers();
    for (let i = 0; i < RUNS / 5; i++) {
      const missed = anyDay(pick);
      jest.setSystemTime(startOf(missed) + Math.floor(pick(SHARES) * lengthOf(missed)));
      useGymStore.setState({ streak: streakOf(5), frozenDates: [] });
      for (let k = pick([1, 2, 3]); k > 0; k--) useGymStore.getState().applyFreeze();
      const { frozenDates, streak } = useGymStore.getState();
      expect(frozenDates).toEqual([missed]);
      expect(streak.freezesAvailable).toBe(0);

      const after = addDays(missed, 1);
      const server = [row(addDays(missed, -1), 40), row(after, 40)];
      const view = monthView(missed, after, server, [], frozenDates);
      const frozenCells = view.cells.filter((c) => c?.frozen).map((c) => c?.date);
      expect(frozenCells).toEqual([missed]);
      expect(view.freezes).toBe(1);
    }
  });
});

describe('daylight saving in Adelaide', () => {
  test.each(YEARS)('%i: the first Sunday in April is 25 hours and in October 23, with no double count or gap', (year) => {
    const april = firstSunday(year, 4);
    const october = firstSunday(year, 10);
    expect(lengthOf(april)).toBe(25 * HOUR);
    expect(lengthOf(october)).toBe(23 * HOUR);
    expect(lengthOf(addDays(april, -1))).toBe(24 * HOUR);
    expect(lengthOf(addDays(october, 1))).toBe(24 * HOUR);

    for (const day of [april, october]) {
      const week = Array.from({ length: 5 }, (_, i) => addDays(day, i - 2));
      expect(week).toEqual(Array.from({ length: 5 }, (_, i) => shiftISO(day, i - 2)));
      expect(new Set(week).size).toBe(5);
      // Every quarter hour of the day, and nothing either side, is keyed to it.
      for (let at = startOf(day); at < startOf(addDays(day, 1)); at += HOUR / 4) expect(isoDate(new Date(at))).toBe(day);
      expect(isoDate(new Date(startOf(day) - 1))).toBe(addDays(day, -1));
      expect(isoDate(new Date(startOf(addDays(day, 1))))).toBe(addDays(day, 1));
    }
  });

  test('a session on each DST Sunday counts once in its month', () => {
    for (const day of [firstSunday(2026, 4), firstSunday(2026, 10)]) {
      const view = monthView(day, day, [row(day, 50)], [{ date: day, minutes: 50 }], []);
      expect(view.sessions).toBe(1);
      expect(view.cells.filter((c) => c?.sessions)).toHaveLength(1);
    }
  });
});

describe('29 February', () => {
  test.each(YEARS)('%i: February has its own length and 29 February is one day', (year) => {
    const isLeap = new Date(year, 1, 29).getMonth() === 1;
    const feb = `${year}-02-01`;
    const days = monthGrid(feb).filter((d): d is string => d !== null);
    expect(days).toHaveLength(isLeap ? 29 : 28);
    expect(addDays(`${year}-02-28`, 1)).toBe(isLeap ? `${year}-02-29` : `${year}-03-01`);
    expect(shiftISO(`${year}-02-28`, 1)).toBe(addDays(`${year}-02-28`, 1));
    if (!isLeap) return;
    expect(addDays(`${year}-02-29`, 1)).toBe(`${year}-03-01`);
    expect(lengthOf(`${year}-02-29`)).toBe(24 * HOUR);
    const view = monthView(feb, `${year}-03-01`, [row(`${year}-02-29`, 30)], [{ date: `${year}-02-29`, minutes: 30 }], [`${year}-02-29`]);
    expect(view.sessions).toBe(1);
    expect(view.freezes).toBe(0);
  });
});
