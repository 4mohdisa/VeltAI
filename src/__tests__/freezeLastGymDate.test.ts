// PHASE4_ROWS.md row 31, hunt round 1436: a freeze moves the server's last_gym_date to
// the day it covers (backend gym.go freeze), but the store moved only freezeDate, so the
// device kept yesterday as the last gym day. Training on the frozen day and then losing
// that session put yesterday back, a day the server had already moved past.
import { api, type GymStreak } from '@/lib/api';
import { addDays } from '@/lib/date/localDate';
import { useGymStore } from '@/lib/data/gymStore';
import { streakFromApi, todayISO } from '@/lib/data/mappers';
import { applyFreeze } from '@/lib/data/mutations';

beforeEach(() => {
  jest.useFakeTimers({ doNotFake: ['setImmediate'], now: new Date(2026, 11, 6, 9, 30, 0) });
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('a freeze moves the last gym day to the frozen day, as the server does', async () => {
  const today = todayISO();
  expect(today).toBe('2026-12-06');
  const row: GymStreak = {
    current_streak: 4,
    longest_streak: 4,
    total_days: 9,
    last_gym_date: today,
    freeze_used: true,
    last_freeze_date: today,
  };
  jest.spyOn(api.gym, 'freeze').mockResolvedValue(row);
  useGymStore.getState().reset();
  useGymStore.setState({
    streak: { current: 4, longest: 4, totalGymDays: 9, freezesAvailable: 1, gymLoggedToday: false, lastGymDate: addDays(today, -1), freezeDate: null },
    sessions: [],
    loggedDays: [],
    frozenDates: [],
  });

  await applyFreeze();
  expect(useGymStore.getState().streak.lastGymDate).toBe(streakFromApi(row).lastGymDate);

  // Training on the frozen day and losing that session restores the frozen day, not yesterday.
  useGymStore.getState().logGymSession();
  const { id } = useGymStore.getState().sessions[0];
  useGymStore.getState().removeSession(id, today, false);
  expect(useGymStore.getState().streak).toMatchObject({ lastGymDate: today, freezeDate: today, freezesAvailable: 0 });
});
