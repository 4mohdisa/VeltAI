// PHASE4_ROWS.md row 31, item 11: a mounted useGymRange or useGymMonth (src/lib/data/gymRange.ts)
// drops the sessions it holds when the account changes, and reads again. Real hooks and queue;
// @/lib/api is mocked at the module boundary.
import type { GymSession } from '@/lib/api';
import { useGymMonth, useGymRange, type GymMonth } from '@/lib/data/gymRange';
import { setQueueAccount } from '@/lib/offline/queue';

import { mountHook, type MountedHook } from './helpers/useApiHarness';
import { act } from './render/helpers';

const mockListSessions = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: { gym: { listSessions: (...args: unknown[]) => mockListSessions(...args) } },
}));

const DATE = '2026-11-30';

const sessionsOf = (userId: string): GymSession[] => [
  {
    id: `session of ${userId}`,
    user_id: userId,
    date: DATE,
    name: 'Push',
    notes: null,
    duration_minutes: 45,
    created_at: `${DATE}T08:00:00Z`,
  },
];
const OF_A = sessionsOf('user-a');
const OF_B = sessionsOf('user-b');

const READING = { sessions: [], loading: true, error: false };

/** The next read stays on the wire until it is answered or fails. */
function hold() {
  let answer: (rows: GymSession[]) => void = () => undefined;
  let fail: (e: Error) => void = () => undefined;
  mockListSessions.mockReturnValueOnce(
    new Promise<GymSession[]>((resolve, reject) => {
      answer = resolve;
      fail = reject;
    }),
  );
  const settle = (end: () => void) =>
    act(async () => {
      end();
      await new Promise((r) => setImmediate(r));
    });
  return {
    answer: (rows: GymSession[]) => settle(() => answer(rows)),
    fail: () => settle(() => fail(new Error('unauthorized'))),
  };
}

const changeTo = (account: string | null) => act(() => setQueueAccount(account));

describe.each<[string, (date: string) => GymMonth]>([
  ['useGymRange', (date) => useGymRange(7, date)],
  ['useGymMonth', useGymMonth],
])('%s', (_name, useSessions) => {
  let hook: MountedHook<string, GymMonth>;

  beforeEach(async () => {
    mockListSessions.mockReset();
    await setQueueAccount('user-a');
    mockListSessions.mockResolvedValueOnce(OF_A);
    hook = await mountHook(useSessions, DATE);
    expect(hook.latest()).toMatchObject({ sessions: OF_A, loading: false, error: false });
  });

  afterEach(() => hook.unmount());

  test("an account switch drops A's sessions and shows B's read", async () => {
    const readOfB = hold();
    await changeTo('user-b');
    expect(hook.latest()).toMatchObject(READING);

    await readOfB.answer(OF_B);
    expect(hook.latest()).toMatchObject({ sessions: OF_B, loading: false, error: false });
  });

  test("a sign-out drops A's sessions, and a refused read brings none back", async () => {
    const signedOutRead = hold();
    await changeTo(null);
    expect(hook.latest()).toMatchObject(READING);

    await signedOutRead.fail();
    expect(hook.latest()).toMatchObject({ sessions: [], loading: false, error: true });
  });
});
