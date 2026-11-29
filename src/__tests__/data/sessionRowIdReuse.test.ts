// A second workout saved on a logged day gets its own session row: its server id
// never lands on the first session's row, sent at once, queued or overlapping.
// fetch is mocked; secure-store is the in-memory jest mock (moduleNameMapper).
import { logGymSession } from '@/lib/data/mutations';
import { useGymStore } from '@/lib/data/gymStore';
import { todayISO } from '@/lib/data/mappers';
import { flush, pendingCount, __resetForTests } from '@/lib/offline/queue';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const setFetch = (fn: jest.Mock) => {
  (globalThis as unknown as { fetch: unknown }).fetch = fn;
};
const tick = () => new Promise((r) => setImmediate(r));
const todayRows = () => useGymStore.getState().sessions.filter((s) => s.day === todayISO());
const idOf = (minutes: number) => todayRows().find((s) => s.durationMin === minutes)?.id;

/** Every session create answers with its own id, sess-1 then sess-2. */
function online() {
  let created = 0;
  const fetchMock = jest.fn(async (url: string) => ({
    ok: true,
    status: 201,
    json: async () => ({ data: { id: url.endsWith('/api/gym/sessions') ? `sess-${++created}` : 'step' }, error: null }),
  }));
  setFetch(fetchMock);
  return fetchMock;
}
const offline = () => setFetch(jest.fn(() => Promise.reject(new TypeError('Network request failed'))));

const saveFirst = () => logGymSession({ durationMin: 30 }, { name: 'Push', exercises: [], completionRate: 1 });
const saveSecond = () => logGymSession({ durationMin: 50 }, { name: 'Pull', exercises: [], completionRate: 1 });

beforeEach(async () => {
  await __resetForTests();
  useGymStore.getState().reset();
  useGymStore.setState((s) => ({ streak: { ...s.streak, gymLoggedToday: false } }));
});

test('one after the other: each save keeps its own server id', async () => {
  const fetchMock = online();
  saveFirst();
  await tick();
  saveSecond();
  await tick();

  expect(todayRows()).toHaveLength(2);
  expect(idOf(30)).toBe('sess-1');
  expect(idOf(50)).toBe('sess-2');
  expect(fetchMock.mock.calls.filter(([url]) => url.endsWith('/api/gym/sessions'))).toHaveLength(2);
});

test('the second save before the first has landed: each id lands on its own row', async () => {
  online();
  saveFirst();
  saveSecond();
  expect(new Set(todayRows().map((s) => s.id)).size).toBe(2);
  await tick();

  expect(idOf(30)).toBe('sess-1');
  expect(idOf(50)).toBe('sess-2');
});

test('both queued offline: the replay puts each id on its own row', async () => {
  offline();
  saveFirst();
  await tick();
  saveSecond();
  await tick();
  expect(pendingCount()).toBe(2);

  online();
  await flush();
  expect(idOf(30)).toBe('sess-1');
  expect(idOf(50)).toBe('sess-2');
});

test('a second workout counts the day, the streak and the calendar echo once', async () => {
  online();
  saveFirst();
  const { streak, loggedDays } = useGymStore.getState();
  saveSecond();
  await tick();

  expect(useGymStore.getState().streak).toEqual(streak);
  expect(useGymStore.getState().loggedDays).toEqual(loggedDays);
});

test('a one-tap log on a logged day still adds nothing', async () => {
  const fetchMock = online();
  saveFirst();
  await tick();
  fetchMock.mockClear();
  logGymSession();
  await tick();

  expect(todayRows()).toHaveLength(1);
  expect(fetchMock).not.toHaveBeenCalled();
});
