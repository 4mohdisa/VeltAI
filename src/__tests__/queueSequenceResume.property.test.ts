// PHASE4_ROWS.md row 31, round 268: queued gym sequences (create → exercises → complete)
// killed mid-run and resumed from what queue.ts persisted (runUnit: serverId, doneSteps).
// Each seed queues a few workouts through runOrQueueSequence, then flushes them against a
// server that fails requests at random, and kills the app (restart from secure-store) when
// a request hangs. Checked after every flush and at the end: each workout exists once, its
// exercises arrive once each and in order, and none is lost. Only a request the server never
// carried out hangs, or a create, which the server saves once per Idempotency-Key: an
// exercise carried out but not answered is sent again by design (runUnit's ponytail note).
import { __resetForTests, __resetMemoryForTests, flush, loadQueue, pendingCount, runOrQueueSequence } from '@/lib/offline/queue';
import { FaultyServer, type Fault } from './helpers/faultyServer';
import { pickFrom, type Pick } from './helpers/seededPick';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const SEEDS = 200;
const FLUSHES = 12;
const SESSIONS = '/api/gym/sessions';
const WORKOUTS = [1, 1, 2, 3] as const;
const EXERCISE_COUNTS = [0, 1, 2, 4] as const;
const FAULTS: readonly (Fault | undefined)[] = [undefined, undefined, undefined, 'lostBefore', 503, 429, 'hangsBefore'];
const CREATE_FAULTS: readonly (Fault | undefined)[] = [...FAULTS, 'lostAfter', 'hangsAfter'];
const hangs = (fault?: Fault) => fault === 'hangsBefore' || fault === 'hangsAfter';

const settle = () => new Promise((r) => setImmediate(r));

type Planned = { name: string; exercises: string[] };

class Run {
  private readonly server: FaultyServer;
  private readonly planned: Planned[] = [];
  /** Off while a workout is first sent: a kill then loses the write before it is queued. */
  private mayHang = false;
  private calm = false;
  problems: string[] = [];

  constructor(
    private readonly seed: number,
    private readonly pick: Pick,
  ) {
    this.server = new FaultyServer('2026-12-09', (_method, path) => {
      if (this.calm) return undefined;
      const fault = this.pick(path === SESSIONS ? CREATE_FAULTS : FAULTS);
      return hangs(fault) && !this.mayHang ? undefined : fault;
    });
  }

  async queue(): Promise<void> {
    for (let w = this.pick(WORKOUTS); w > 0; w--) {
      const name = `s${this.seed}-w${this.planned.length}`;
      const exercises = Array.from({ length: this.pick(EXERCISE_COUNTS) }, (_, i) => `${name}-e${i}`);
      this.planned.push({ name, exercises });
      const steps = [
        ...exercises.map((exercise) => ({ path: `${SESSIONS}/{id}/exercises`, body: { name: exercise } })),
        { path: `${SESSIONS}/{id}/complete`, body: { completion_rate: 1 } },
      ];
      await runOrQueueSequence(SESSIONS, { name }, steps);
    }
    this.mayHang = true;
  }

  /** A flush, or a kill when a request hangs: the app restarts from what was persisted. */
  async flushOrKill(): Promise<void> {
    const from = this.server.writes.length;
    let done = false;
    const run = flush().then(() => (done = true));
    while (!done && !this.server.writes.slice(from).some((w) => hangs(w.fault))) await settle();
    if (done) return void (await run);
    __resetMemoryForTests();
    await loadQueue();
  }

  check(step: string, finished: boolean): void {
    for (const { name, exercises } of this.planned) {
      const workouts = this.server.workoutsNamed(name);
      if (workouts.length > 1) this.problems.push(`${step}: ${name} created ${workouts.length} times`);
      const sent = workouts[0]?.exercises ?? [];
      if (sent.join() !== exercises.slice(0, sent.length).join()) this.problems.push(`${step}: ${name} got [${sent}], planned [${exercises}]`);
      if (finished && (sent.length !== exercises.length || !workouts[0]?.completed)) {
        this.problems.push(`${step}: ${name} lost steps: got [${sent}], completed ${workouts[0]?.completed ?? false}`);
      }
    }
  }

  /** The network comes back for good: every workout finishes. */
  async drain(): Promise<void> {
    this.calm = true;
    await flush();
    if (pendingCount() !== 0) this.problems.push(`drain: ${pendingCount()} still queued`);
    this.check('drain', true);
  }
}

beforeEach(() => {
  jest.useFakeTimers({ doNotFake: ['setImmediate', 'nextTick', 'queueMicrotask'] });
});

afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});

test(`${SEEDS} seeds: a gym sequence killed at any step resumes with no step sent twice or lost`, async () => {
  const failures: string[] = [];
  for (let seed = 1; seed <= SEEDS && failures.length === 0; seed++) {
    await __resetForTests();
    const pick = pickFrom(seed);
    const run = new Run(seed, pick);
    await run.queue();
    run.check('queued', false);
    for (let i = 0; i < FLUSHES && run.problems.length === 0; i++) {
      await run.flushOrKill();
      run.check(`flush ${i}`, false);
    }
    if (run.problems.length === 0) await run.drain();
    if (run.problems.length > 0) failures.push(`seed ${seed}: ${run.problems[0]}`);
  }
  expect(failures).toEqual([]);
});
