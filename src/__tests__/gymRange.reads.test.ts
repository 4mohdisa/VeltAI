// PHASE4_ROWS.md row 31: useGymRange and useGymMonth (src/lib/data/gymRange.ts) show only
// sessions answered to the account signed in, in the shape the screens read. Mounts the
// real hooks through the shared harness and mocks @/lib/api at the module boundary.
import TestRenderer from 'react-test-renderer';

import { useGymMonth, useGymRange } from '@/lib/data/gymRange';
import { __resetForTests, closeQueueSession, setQueueAccount } from '@/lib/offline/queue';

import { mountHook, readHook } from './helpers/useApiHarness';

const mockListSessions = jest.fn();
jest.mock('@/lib/api', () => ({
  api: { gym: { listSessions: (...args: unknown[]) => mockListSessions(...args) } },
}));

const TODAY = '2026-11-30';
const SESSION = {
  id: 's1',
  user_id: 'u1',
  date: TODAY,
  name: 'Push',
  notes: null,
  duration_minutes: 45,
  created_at: `${TODAY}T08:00:00Z`,
  exercises: [{ name: 'Bench press' }],
};

const READING_AGAIN = { sessions: [], loading: true, error: false };

const settle = () => TestRenderer.act(async () => void (await new Promise((r) => setImmediate(r))));

beforeEach(async () => {
  mockListSessions.mockReset();
  await __resetForTests();
  await setQueueAccount('user-a');
});

describe.each([
  ['useGymRange', () => useGymRange(7, TODAY)],
  ['useGymMonth', () => useGymMonth(TODAY)],
])('%s', (_name, useSessions) => {
  async function mountHeld() {
    let answer: (rows: unknown) => void = () => undefined;
    mockListSessions.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    const hook = await mountHook(useSessions, undefined);
    return {
      hook,
      answer: (rows: unknown) => {
        answer(rows);
        return settle();
      },
    };
  }

  describe.each([
    ['sign out', closeQueueSession],
    ['account switch', () => setQueueAccount('user-b')],
  ])('after a %s', (_label, leave) => {
    /** The read that follows gets no answer. */
    const leaveHeld = () => {
      mockListSessions.mockReturnValueOnce(new Promise(() => undefined));
      return TestRenderer.act(leave);
    };

    test('drops a late answer and reads again', async () => {
      const { hook, answer } = await mountHeld();
      await leaveHeld();
      await answer([SESSION]);
      expect(hook.latest()).toMatchObject(READING_AGAIN);
      hook.unmount();
    });

    test('leaves no error shown before it', async () => {
      mockListSessions.mockRejectedValueOnce(new Error('network request failed'));
      const hook = await mountHook(useSessions, undefined);
      expect(hook.latest()).toMatchObject({ sessions: [], loading: false, error: true });
      await leaveHeld();
      expect(hook.latest()).toMatchObject(READING_AGAIN);
      hook.unmount();
    });
  });

  test('shows a read answered in the same account', async () => {
    const { hook, answer } = await mountHeld();
    await setQueueAccount('user-a');
    await answer([SESSION]);
    expect(hook.latest()).toMatchObject({ sessions: [SESSION], loading: false, error: false });
    hook.unmount();
  });

  test.each([
    ['no sessions', []],
    ['a session with no duration and no exercises', [{ ...SESSION, duration_minutes: null, exercises: undefined }]],
  ])('shows %s', async (_label, rows) => {
    mockListSessions.mockResolvedValueOnce(rows);
    expect(await readHook(useSessions)).toMatchObject({ sessions: rows, loading: false, error: false });
  });

  test.each<[string, unknown]>([
    ['null', null],
    ['an object', { sessions: [SESSION] }],
    ['text rows', ['s1']],
    ['a session with no date', [{ ...SESSION, date: undefined }]],
    ['a duration that is text', [SESSION, { ...SESSION, duration_minutes: '45' }]],
    ['exercises that are not a list', [{ ...SESSION, exercises: {} }]],
    ['an exercise with no name', [{ ...SESSION, exercises: [{ sets: 3 }] }]],
  ])('rejects %s: no sessions, as a failed read', async (_label, answer) => {
    mockListSessions.mockResolvedValueOnce(answer);
    expect(await readHook(useSessions)).toMatchObject({ sessions: [], loading: false, error: true });
  });
});
