// Row 31, round 1359: a freeze moves the server's last_gym_date to today
// (backend/internal/gym/gym.go freeze), and training on that day clears
// last_freeze_date (bumpStreak). So a day the server froze and nobody trained on
// must not read as logged: the quick log would be skipped and the log sheet would
// say today is already logged.
import { logGymSession } from '@/lib/data/mutations';
import { currentStreak, useGymStore } from '@/lib/data/gymStore';
import { streakFromApi, todayISO } from '@/lib/data/mappers';

jest.mock('@/lib/offline/queue', () => ({
  ...jest.requireActual('@/lib/offline/queue'),
  runOrQueueSequence: jest.fn(async () => null),
}));

const row = (lastFreezeDate: string | null) => ({
  current_streak: 4,
  longest_streak: 9,
  last_gym_date: todayISO(),
  freeze_used: true,
  last_freeze_date: lastFreezeDate,
  total_days: 12,
});

beforeEach(() => useGymStore.getState().reset());

test('a day the server froze is not a day trained, so the quick log still writes', () => {
  const streak = streakFromApi(row(todayISO()));
  expect(currentStreak(streak).gymLoggedToday).toBe(false);

  useGymStore.setState({ streak, sessions: [] });
  logGymSession();
  expect(useGymStore.getState().sessions).toHaveLength(1);
});

test('a day trained on, with no freeze covering it, is logged', () => {
  expect(streakFromApi(row(null)).gymLoggedToday).toBe(true);
});
