// In-session gym store (Task 1b) — streak and session history, seeded from mock
// in dev only. Logging a session updates the streak and records TODAY'S DATE, so
// the Gym month calendar shows it on its real day before the server row lands.
// No cross-restart persistence (backend).
//
// V7 (DECISIONS.md): this used to hold a 30-slot `calendar` keyed by index,
// with "today" hard-wired to slot 29 and nothing ever filling it from the
// server — a release build's calendar stayed empty forever while the real
// streak sat beside it. Days are now recorded by ISO date and the calendar is
// built from the sessions the server returns (lib/data/gymRange.ts).
import { create } from 'zustand';

import { mockGymSessions, mockStreak, type GymSession } from '@/lib/mock/data';
import { isDevBuild } from '@/lib/env';
import { addDays } from './foodDays';
import { todayISO } from './mappers';

export type Streak = {
  current: number;
  longest: number;
  totalGymDays: number;
  freezesAvailable: number;
  /** True for `lastGymDate` only; read it through currentStreak. */
  gymLoggedToday: boolean;
  /** The local day last trained (server `last_gym_date`); null or absent when there is none. */
  lastGymDate?: string | null;
  /** The day the active freeze covers (server `last_freeze_date`); null or
   *  absent when there is none. */
  freezeDate?: string | null;
  /** The figures before this device counted `lastGymDate` in; absent when they are
   *  the server's own. */
  uncounted?: Pick<Streak, 'current' | 'longest' | 'totalGymDays' | 'lastGymDate'> &
    Partial<Pick<Streak, 'freezesAvailable' | 'freezeDate'>>;
};

/** The streak as of now: a flag set on an earlier day no longer counts as today's. */
export const currentStreak = (streak: Streak): Streak =>
  streak.gymLoggedToday && streak.lastGymDate !== todayISO() ? { ...streak, gymLoggedToday: false } : streak;

/** The streak with today marked logged, its counts untouched. */
export const markToday = (streak: Streak): Streak => {
  if (currentStreak(streak).gymLoggedToday) return streak;
  const { current, longest, totalGymDays, lastGymDate } = streak;
  return { ...streak, gymLoggedToday: true, lastGymDate: todayISO(), uncounted: { current, longest, totalGymDays, lastGymDate } };
};

/** The streak with today counted in, once. Training on the day a freeze covers gives
 *  the freeze back, as the server's bumpStreak does; uncounting the day takes it back. */
export const countToday = (streak: Streak): Streak => {
  if (currentStreak(streak).gymLoggedToday) return streak;
  const current = streak.current + 1;
  const marked = markToday(streak);
  const { freezesAvailable, freezeDate } = streak;
  const refund =
    freezeDate === todayISO()
      ? { freezesAvailable: 1, freezeDate: null, uncounted: { ...marked.uncounted!, freezesAvailable, freezeDate } }
      : {};
  return {
    ...marked,
    current,
    longest: Math.max(streak.longest, current),
    totalGymDays: streak.totalGymDays + 1,
    ...refund,
  };
};

/** The streak without `day`, if this device is what counted it. */
const uncountDay = (streak: Streak, day: string): Streak =>
  streak.uncounted && streak.lastGymDate === day
    ? { ...streak, ...streak.uncounted, gymLoggedToday: false, uncounted: undefined }
    : streak;

/** A session logged on THIS device, by ISO date. `minutes` is null when no
 *  duration was given — never 0, which would read as a zero-minute workout. */
export type LoggedDay = { date: string; minutes: number | null };

// Also the save's idempotency key, so it must be unique across the user's devices.
let gid = 0;
const sessionId = () => `g_${Date.now().toString(36)}_${(gid++).toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

/** A session row in the store. `date` is display text; `day` is the local calendar
 *  day it belongs to, absent only on the dev seed. */
export type StoredGymSession = GymSession & { day?: string };

type NewGymSession = Partial<Omit<GymSession, 'id' | 'date'>> & { energy?: number };

/** A session row for today with its own local id. No fabricated duration/effort:
 *  a one-tap log knows only that it happened. */
export const newTodaySession = (session?: NewGymSession): StoredGymSession => ({
  id: sessionId(),
  date: 'Today',
  day: todayISO(),
  ...session,
  durationMin: session?.durationMin ?? null,
  effort: session?.effort ?? null,
});

type GymState = {
  streak: Streak;
  sessions: StoredGymSession[];
  /** Days trained on this device, by date — the calendar's echo of a log whose
   *  server row has not been read back yet. */
  loggedDays: LoggedDay[];
  /** Days a freeze was applied to from this device, by date. */
  frozenDates: string[];

  /** Log today's gym session: records today's date, extends the streak, prepends
   *  history. `energy` (1–5) is device-local only — the backend session row has
   *  no field for it. */
  logGymSession: (session?: NewGymSession) => void;
  /** Take back a session the server refused. Its day stays logged while another
   *  session holds it: one in the store, or (`dayQueued`) one still queued. */
  removeSession: (id: string, day: string, dayQueued: boolean) => void;
  /** Spend a freeze token to protect the day `offsetDays` from today (0 = today). */
  applyFreeze: (offsetDays?: number) => void;

  /** Sign-out: back to the seeded initial state (no user data retained). */
  reset: () => void;
};

// A RELEASE build starts EMPTY. Seeding a 13-day streak, 47 total gym days and
// past sessions meant a real user saw achievements they never earned presented
// as their own — App Store 2.1, and the same fabricated-data failure that has
// bitten this codebase twice before. Dev keeps the streak and history seed so the
// keyless offline experience stays navigable; the calendar has no seed in either
// build, because it is drawn from real sessions only.
function seedGym(): Pick<GymState, 'streak' | 'sessions' | 'loggedDays' | 'frozenDates'> {
  if (!isDevBuild()) {
    return {
      streak: { current: 0, longest: 0, totalGymDays: 0, freezesAvailable: 0, gymLoggedToday: false },
      sessions: [],
      loggedDays: [],
      frozenDates: [],
    };
  }
  return {
    streak: { ...mockStreak },
    sessions: mockGymSessions.map((x) => ({ ...x })),
    loggedDays: [],
    frozenDates: [],
  };
}

export const useGymStore = create<GymState>((set) => ({
  ...seedGym(),
  reset: () => set({ ...seedGym() }),

  logGymSession: (session) =>
    set((s) => {
      if (currentStreak(s.streak).gymLoggedToday) return s;
      const today = todayISO();
      return {
        streak: countToday(s.streak),
        loggedDays: [...s.loggedDays.filter((d) => d.date !== today), { date: today, minutes: session?.durationMin ?? null }],
        sessions: [newTodaySession(session), ...s.sessions.filter((x) => x.day !== today)],
      };
    }),

  removeSession: (id, day, dayQueued) =>
    set((s) => {
      const sessions = s.sessions.filter((x) => x.id !== id);
      const first = sessions.findLast((x) => x.day === day);
      return {
        sessions,
        loggedDays: s.loggedDays.flatMap((d) => {
          if (d.date !== day) return [d];
          return first ? [{ date: day, minutes: first.durationMin }] : [];
        }),
        streak: first || dayQueued ? s.streak : uncountDay(s.streak, day),
      };
    }),

  applyFreeze: (offsetDays = 0) =>
    set((s) =>
      s.streak.freezesAvailable <= 0
        ? s
        : {
            // The day it covers, as the server's last_freeze_date: training on it refunds the freeze.
            streak: { ...s.streak, freezesAvailable: s.streak.freezesAvailable - 1, freezeDate: addDays(todayISO(), offsetDays) },
            // By date, not by grid slot. The calendar only draws a freeze on a day
            // that has arrived, so one for an upcoming day waits for its day.
            frozenDates: [...new Set([...s.frozenDates, addDays(todayISO(), offsetDays)])],
          },
    ),
}));
