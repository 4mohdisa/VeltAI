// Row 31, round 1360: training on the day a freeze covers gives the freeze back on
// the server (backend/internal/gym/gym.go bumpStreak), so the device does the same
// when it counts the day in, before any refresh. A session the server then refuses
// takes the refund back with the day.
import { logGymSession } from '@/lib/data/mutations';
import { useGymStore } from '@/lib/data/gymStore';
import { addDays } from '@/lib/data/foodDays';
import { todayISO } from '@/lib/data/mappers';

jest.mock('@/lib/offline/queue', () => ({
  ...jest.requireActual('@/lib/offline/queue'),
  runOrQueueSequence: jest.fn(async () => null),
}));

beforeEach(() => {
  useGymStore.getState().reset();
  useGymStore.setState((s) => ({
    streak: { ...s.streak, current: 3, freezesAvailable: 1, gymLoggedToday: false, lastGymDate: addDays(todayISO(), -1), freezeDate: null },
    sessions: [],
  }));
  useGymStore.getState().applyFreeze(0);
});

test('a quick log on a day this device froze counts the day and gives the freeze back', () => {
  expect(useGymStore.getState().streak).toMatchObject({ freezesAvailable: 0, freezeDate: todayISO() });

  logGymSession();
  expect(useGymStore.getState().streak).toMatchObject({ current: 4, freezesAvailable: 1, freezeDate: null, gymLoggedToday: true });
});

test('a refused session takes the refund back with the day', () => {
  logGymSession();
  const { id } = useGymStore.getState().sessions[0];
  useGymStore.getState().removeSession(id, todayISO(), false);
  expect(useGymStore.getState().streak).toMatchObject({ current: 3, freezesAvailable: 0, freezeDate: todayISO(), gymLoggedToday: false });
});
