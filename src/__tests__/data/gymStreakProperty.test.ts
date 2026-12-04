/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide"}
 */
// PHASE4_ROWS.md row 31, round 1363: property tests on the freeze rules that rounds 1359
// and 1360 fixed. The server (backend/internal/gym/gym.go) moves last_gym_date to the
// day a freeze covers, and training that day counts it and gives the freeze back
// (bumpStreak). The device reads that (streakFromApi) and mirrors it (countToday).
import type { GymStreak } from '@/lib/api';
import { shiftISO } from '@/lib/data/energyRange';
import { addDays, fromIso } from '@/lib/data/foodDays';
import { currentStreak, useGymStore, type Streak } from '@/lib/data/gymStore';
import { streakFromApi, todayISO } from '@/lib/data/mappers';
import { logGymSession } from '@/lib/data/mutations';
import { pickFrom, type Pick } from '../helpers/seededPick';

jest.mock('@/lib/offline/queue', () => ({
  ...jest.requireActual('@/lib/offline/queue'),
  runOrQueueSequence: jest.fn(async () => null),
}));

const SEED = 1363;
const RUNS = 250;
const OFFSETS = Array.from({ length: 4000 }, (_, i) => i - 2000);
const SHARES = Array.from({ length: 1000 }, (_, i) => i / 1000);
const COUNTS = Array.from({ length: 60 }, (_, i) => i);
const YEARS = Array.from({ length: 13 }, (_, i) => 2024 + i);
const STEPS = Array.from({ length: 12 }, (_, i) => i + 1);
const EVENTS = ['freeze', 'log', 'workout', 'refuse'] as const;

const anyDay = (pick: Pick) => shiftISO('2026-12-05', pick(OFFSETS));
const startOf = (day: string) => fromIso(day).getTime();
/** Some moment of `day` on the device clock, a 23 or 25 hour day included. */
const sometimeOn = (pick: Pick, day: string) =>
  jest.setSystemTime(startOf(day) + Math.floor(pick(SHARES) * (startOf(addDays(day, 1)) - startOf(day))));

/** The first Sunday of `month` (1-based): Adelaide's clocks change on the first Sunday of April and October. */
function firstSunday(year: number, month: number): string {
  const first = `${year}-${String(month).padStart(2, '0')}-01`;
  return addDays(first, (7 - fromIso(first).getDay()) % 7);
}

/** Runs `check` RUNS times, naming the seed and run in any failure. */
function forAll(check: (pick: Pick) => void): void {
  const pick = pickFrom(SEED);
  for (let run = 0; run < RUNS; run++) {
    try {
      check(pick);
    } catch (e) {
      throw new Error(`seed ${SEED}, run ${run}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
}

/** A device with `current` days trained up to yesterday and its one freeze unspent. */
function startDay(current: number): Streak {
  useGymStore.getState().reset();
  const streak: Streak = {
    current,
    longest: current,
    totalGymDays: current,
    freezesAvailable: 1,
    gymLoggedToday: false,
    lastGymDate: addDays(todayISO(), -1),
    freezeDate: null,
  };
  useGymStore.setState({ streak, sessions: [] });
  return streak;
}

const gym = () => useGymStore.getState();
const todaysIds = () => gym().sessions.filter((s) => s.day === todayISO()).map((s) => s.id);

/** One event on today: the server refuses a freeze on a day already trained, so it is not spent. */
function apply(event: (typeof EVENTS)[number], pick: Pick): void {
  if (event === 'freeze' && !currentStreak(gym().streak).gymLoggedToday) gym().applyFreeze(0);
  if (event === 'log') logGymSession();
  if (event === 'workout') logGymSession(undefined, { exercises: [] });
  const ids = todaysIds();
  if (event === 'refuse' && ids.length > 0) gym().removeSession(pick(ids), todayISO(), false);
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('(a) a day the server froze never reads as trained', () => {
  forAll((pick) => {
    const day = anyDay(pick);
    sometimeOn(pick, day);
    const lastGym = pick([day, addDays(day, -1), addDays(day, -2)]);
    const row: GymStreak = {
      current_streak: pick(COUNTS),
      longest_streak: pick(COUNTS),
      last_gym_date: lastGym,
      freeze_used: pick([true, false]),
      last_freeze_date: pick([lastGym, null, addDays(day, -3)]),
      total_days: pick(COUNTS),
    };
    const logged = streakFromApi(row).gymLoggedToday;
    if (row.last_freeze_date === row.last_gym_date && logged) throw new Error(`frozen day read as trained: ${JSON.stringify(row)}`);
    expect(logged).toBe(lastGym === day && row.last_freeze_date !== lastGym);
  });
});

test('(b) a freeze keeps the streak as it is, and training that day adds exactly one', () => {
  forAll((pick) => {
    sometimeOn(pick, anyDay(pick));
    const before = startDay(pick(COUNTS));
    gym().applyFreeze(0);
    expect(gym().streak).toMatchObject({
      current: before.current,
      longest: before.longest,
      totalGymDays: before.totalGymDays,
      gymLoggedToday: false,
    });
    logGymSession();
    expect(gym().streak).toMatchObject({ current: before.current + 1, totalGymDays: before.totalGymDays + 1 });
  });
});

test('(c) whatever happens in a day, the device holds one freeze or the day frozen, never more', () => {
  forAll((pick) => {
    sometimeOn(pick, anyDay(pick));
    const before = startDay(pick(COUNTS));
    const events = Array.from({ length: pick(STEPS) }, () => pick(EVENTS));
    for (const event of events) {
      apply(event, pick);
      const { streak } = gym();
      const frozen = streak.freezeDate === todayISO() ? 1 : 0;
      const trained = currentStreak(streak).gymLoggedToday;
      // As bumpStreak: a day trained on is never left frozen, its freeze is given back.
      if (streak.freezesAvailable + frozen !== 1 || (trained && frozen === 1)) {
        throw new Error(`after ${events.join(', ')}: ${JSON.stringify(streak)}`);
      }
      expect(streak.current).toBe(before.current + (trained ? 1 : 0));
    }
  });
});

test("(d) refusing a day's sessions in either order leaves the same streak", () => {
  forAll((pick) => {
    sometimeOn(pick, anyDay(pick));
    const before = startDay(pick(COUNTS));
    if (pick([true, false])) gym().applyFreeze(0);
    const frozenBefore = gym().streak;
    logGymSession();
    logGymSession(undefined, { exercises: [] });
    const [a, b] = todaysIds();
    const saved = gym();
    const refuse = (ids: string[]) => {
      useGymStore.setState(saved);
      for (const id of ids) gym().removeSession(id, todayISO(), false);
      return gym().streak;
    };
    const one = refuse([a, b]);
    expect(refuse([b, a])).toEqual(one);
    expect(one).toMatchObject({ current: before.current, freezesAvailable: frozenBefore.freezesAvailable, freezeDate: frozenBefore.freezeDate });
  });
});

test('(e) across an Adelaide clock change, a freeze covers its own day and is refunded only that day', () => {
  forAll((pick) => {
    const day = firstSunday(pick(YEARS), pick([4, 10]));
    sometimeOn(pick, day);
    startDay(pick(COUNTS));
    gym().applyFreeze(0);
    expect(gym().streak.freezeDate).toBe(day);

    sometimeOn(pick, pick([day, addDays(day, 1)]));
    logGymSession();
    const sameDay = todayISO() === day;
    expect(gym().streak).toMatchObject(sameDay ? { freezesAvailable: 1, freezeDate: null } : { freezesAvailable: 0, freezeDate: day });
  });
});
