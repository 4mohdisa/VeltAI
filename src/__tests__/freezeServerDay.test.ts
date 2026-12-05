// Round 1416: the server picks the frozen day (POST /api/gym/streak/freeze takes no
// date), so the store must record the day the server returns. The app used to stamp
// its own todayISO() after the request came back: a request that crossed local
// midnight froze one day on the server and a different day on the device, and
// training on the device's day then refunded a freeze the server never refunded.
import { api } from '@/lib/api';
import { addDays } from '@/lib/date/localDate';
import { useGymStore } from '@/lib/data/gymStore';
import { todayISO } from '@/lib/data/mappers';
import { applyFreeze } from '@/lib/data/mutations';

afterEach(() => jest.restoreAllMocks());

test('the freeze lands on the day the server froze, not the device clock after the reply', async () => {
  const serverDay = addDays(todayISO(), -1); // the reply arrived after local midnight
  jest.spyOn(api.gym, 'freeze').mockResolvedValue({ last_freeze_date: serverDay } as never);
  useGymStore.getState().reset();
  useGymStore.setState((s) => ({ streak: { ...s.streak, freezesAvailable: 1, freezeDate: null }, frozenDates: [] }));
  await applyFreeze();
  expect(useGymStore.getState().streak).toMatchObject({ freezesAvailable: 0, freezeDate: serverDay });
  expect(useGymStore.getState().frozenDates).toEqual([serverDay]);
});
