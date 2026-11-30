// PHASE4_ROWS.md row 31, item 11: each mounted hook of src/lib/data/gymSchedule.ts drops what it
// holds when the account changes, and reads again. Real hooks and queue; @/lib/api is mocked at
// the module boundary.
import {
  useExerciseProgress,
  useExercises,
  useGymPatterns,
  useSchedule,
  useTemplates,
  useToday,
} from '@/lib/data/gymSchedule';
import { setQueueAccount } from '@/lib/offline/queue';

import { mountHook, type MountedHook } from './helpers/useApiHarness';
import { act } from './render/helpers';

const mockRead = jest.fn();
jest.mock('@/lib/api', () => {
  const read = (...args: unknown[]) => mockRead(...args);
  return {
    ...jest.requireActual('@/lib/api'),
    api: {
      gym: {
        getToday: read,
        getSchedule: read,
        getTemplates: read,
        getExercises: read,
        getGymPatterns: read,
        getExerciseProgress: read,
      },
    },
  };
});

const DATE = '2026-11-30';

type Read = { answer: unknown; loading: boolean; isError: boolean };

const useTodayRead = (): Read => {
  const { today: answer, loading, isError } = useToday();
  return { answer, loading, isError };
};
const useScheduleRead = (): Read => {
  const { schedule: answer, loading, isError } = useSchedule();
  return { answer, loading, isError };
};
const useTemplatesRead = (): Read => {
  const { templates: answer, loading, isError } = useTemplates();
  return { answer, loading, isError };
};
const useExercisesRead = (): Read => {
  const { exercises: answer, loading, isError } = useExercises();
  return { answer, loading, isError };
};
const useGymPatternsRead = (): Read => {
  const { patterns: answer, loading, isError } = useGymPatterns();
  return { answer, loading, isError };
};
const useExerciseProgressRead = (): Read => {
  const { progress: answer, loading, isError } = useExerciseProgress('Bench press');
  return { answer, loading, isError };
};

const template = (name: string) => ({ id: 't1', name, exercises: [] });
const today = (name: string) => ({ is_rest_day: false, template: template(name), exercises: [] });
const schedule = (name: string) => [{ day_of_week: 1, is_rest_day: false, template: template(name) }];
const exercises = (name: string) => [{ id: 'e1', name }];
const patterns = (sessionsPerWeek: number) => ({
  most_trained_muscles: ['chest'],
  least_trained_muscles: ['calves'],
  avg_sessions_per_week: sessionsPerWeek,
  adherence_rate: 0.8,
  customization_rate: 0.2,
  most_missed_day: 'Friday',
  muscle_volume_map: null,
  last_rebuilt: DATE,
});
const progress = (weight: number) => ({
  exercise_name: 'Bench press',
  history: [{ date: DATE, weight, reps: 8, sets: 3 }],
  personal_best: { weight, reps: 8, date: DATE },
  trend: 'maintaining',
});

/** The next read stays on the wire until it is answered or fails. */
function hold() {
  let answer: (body: unknown) => void = () => undefined;
  let fail: (e: Error) => void = () => undefined;
  mockRead.mockReturnValueOnce(
    new Promise((resolve, reject) => {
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
    answer: (body: unknown) => settle(() => answer(body)),
    fail: () => settle(() => fail(new Error('unauthorized'))),
  };
}

const changeTo = (account: string | null) => act(() => setQueueAccount(account));

describe.each([
  { name: 'useToday', useRead: useTodayRead, empty: null, ofA: today('Push'), ofB: today('Pull') },
  { name: 'useSchedule', useRead: useScheduleRead, empty: [], ofA: schedule('Push'), ofB: schedule('Pull') },
  { name: 'useTemplates', useRead: useTemplatesRead, empty: [], ofA: [template('Push')], ofB: [template('Pull')] },
  { name: 'useExercises', useRead: useExercisesRead, empty: [], ofA: exercises('Bench press'), ofB: exercises('Row') },
  { name: 'useGymPatterns', useRead: useGymPatternsRead, empty: null, ofA: patterns(3), ofB: patterns(5) },
  { name: 'useExerciseProgress', useRead: useExerciseProgressRead, empty: null, ofA: progress(60), ofB: progress(40) },
])('$name', ({ useRead, empty, ofA, ofB }) => {
  let hook: MountedHook<undefined, Read>;

  beforeEach(async () => {
    mockRead.mockReset();
    await setQueueAccount('user-a');
    mockRead.mockResolvedValueOnce(ofA);
    hook = await mountHook(useRead, undefined);
    expect(hook.latest()).toEqual({ answer: ofA, loading: false, isError: false });
  });

  afterEach(() => hook.unmount());

  test("an account switch drops A's data and shows B's read", async () => {
    const readOfB = hold();
    await changeTo('user-b');
    expect(hook.latest()).toEqual({ answer: empty, loading: true, isError: false });

    await readOfB.answer(ofB);
    expect(hook.latest()).toEqual({ answer: ofB, loading: false, isError: false });
  });

  test("a sign-out drops A's data, and a refused read brings none back", async () => {
    const signedOutRead = hold();
    await changeTo(null);
    expect(hook.latest()).toEqual({ answer: empty, loading: true, isError: false });

    await signedOutRead.fail();
    expect(hook.latest()).toEqual({ answer: empty, loading: false, isError: true });
  });
});
