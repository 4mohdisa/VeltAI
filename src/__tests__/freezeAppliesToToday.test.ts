// Row 31: a freeze covers today and nothing else. POST /api/gym/streak/freeze takes
// no date and freezes today (backend/internal/gym/gym.go), so applyFreeze takes no
// day either: the request carries none, and the device records the freeze on today.
import { useGymStore } from '@/lib/data/gymStore';
import { todayISO } from '@/lib/data/mappers';
import { applyFreeze } from '@/lib/data/mutations';

const mockFreeze = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: { ...jest.requireActual('@/lib/api').api, gym: { freeze: (...args: unknown[]) => mockFreeze(...args) } },
}));

beforeEach(() => {
  mockFreeze.mockReset().mockResolvedValue({});
  useGymStore.getState().reset();
  useGymStore.setState((s) => ({ streak: { ...s.streak, freezesAvailable: 1, freezeDate: null }, frozenDates: [] }));
});

test('applyFreeze asks the server for a freeze with no day, and records it on today', async () => {
  await applyFreeze();

  expect(mockFreeze).toHaveBeenCalledTimes(1);
  expect(mockFreeze).toHaveBeenCalledWith();
  expect(useGymStore.getState().streak.freezeDate).toBe(todayISO());
  expect(useGymStore.getState().frozenDates).toEqual([todayISO()]);
});
