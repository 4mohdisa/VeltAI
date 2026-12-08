// PHASE4_ROWS.md row 31, round 267: the offline queue's replay and discard paths on their
// own (src/lib/offline/queue.ts). Random queues (empty, one write, repeated keys) are
// flushed against a server that answers each request with a random fault, and writes are
// discarded between flushes and while one is on the wire. Checked against a model after
// every step: a write lands once, a discarded one is never sent again, writes land in the
// order they were queued, and one that failed stays queued for the next flush. fetch is
// mocked; secure-store is the in-memory jest mock.
import { __resetForTests, __resetMemoryForTests, discardQueued, enqueue, flush, loadQueue, pendingCount, queuedWrites } from '@/lib/offline/queue';
import { pickFrom, type Pick } from './helpers/seededPick';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const SEED = 20261209;
const SEQUENCES = 300;
const PATH = '/api/food/logs';
const SIZES = [0, 0, 1, 1, 2, 3, 5, 8] as const;
const STEPS = [0, 1, 3, 6, 10] as const;
const OPS = ['enqueue', 'enqueueSameKey', 'discard', 'discardMissing', 'flush', 'flush', 'flushAndDiscard', 'restart'] as const;
const FAULTS = ['ok', 'ok', 'ok', 'network', 503, 429, 400, 422] as const;

type Fault = (typeof FAULTS)[number];
type Entry = { n: number; key: string };
type Sent = { n: number; key: string; fault: Fault };

const settle = () => new Promise((r) => setImmediate(r));

class Run {
  /** The queue as it should be, oldest first. */
  private model: Entry[] = [];
  private sent: Sent[] = [];
  private discarded = new Set<number>();
  private refused = new Set<number>();
  private next = 0;
  private keys = 0;
  private calm = false;
  private held: (() => void) | null = null;
  private hold = false;
  problems: string[] = [];

  constructor(private readonly pick: Pick) {
    (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async (_url: string, init?: RequestInit) => {
      const { n } = JSON.parse(String(init?.body)) as { n: number };
      const key = (init?.headers as Record<string, string>)['Idempotency-Key'];
      if (this.hold) {
        this.hold = false;
        await new Promise<void>((release) => (this.held = release));
      }
      const fault: Fault = this.calm ? 'ok' : this.pick(FAULTS);
      this.sent.push({ n, key, fault });
      if (fault === 'network') throw new TypeError('Network request failed');
      const ok = fault === 'ok';
      return { ok, status: ok ? 201 : fault, json: async () => (ok ? { data: { id: `srv-${n}` }, error: null } : { data: null, error: 'no' }) };
    });
  }

  async enqueue(sameKey: boolean): Promise<void> {
    const key = sameKey && this.model.length > 0 ? this.pick(this.model).key : `k${this.keys++}`;
    const n = this.next++;
    await enqueue(PATH, { n }, key);
    this.model.push({ n, key });
  }

  async discard(missing: boolean): Promise<void> {
    const key = missing || this.model.length === 0 ? 'never-queued' : this.pick(this.model).key;
    this.discardFromModel(key);
    await discardQueued(key);
  }

  /** discardQueued takes the oldest write under a key. */
  private discardFromModel(key: string): void {
    const at = this.model.findIndex((e) => e.key === key);
    if (at < 0) return;
    this.discarded.add(this.model[at].n);
    this.model.splice(at, 1);
  }

  async flush(): Promise<void> {
    const from = this.sent.length;
    await flush();
    this.applyAnswers(from);
  }

  /** A write is discarded while the one before it is on the wire. */
  async flushAndDiscard(): Promise<void> {
    // ponytail: the write on the wire itself still lands when discarded (discardQueued), so
    // only one under another key is picked.
    const others = this.model.filter((e) => e.key !== this.model[0].key);
    if (others.length === 0) return this.flush();
    const from = this.sent.length;
    this.hold = true;
    const run = flush();
    while (!this.held) await settle();
    const later = this.pick(others);
    this.discardFromModel(later.key);
    await discardQueued(later.key);
    this.held();
    this.held = null;
    await run;
    this.applyAnswers(from);
  }

  async restart(): Promise<void> {
    __resetMemoryForTests();
    await loadQueue();
  }

  /** Walks the requests of one flush: a landed or refused write leaves the queue, and the
   *  first that could not get through ends the flush. */
  private applyAnswers(from: number): void {
    for (const s of this.sent.slice(from)) {
      const head = this.model[0];
      if (!head || head.n !== s.n) {
        this.problems.push(`sent ${s.n} out of order, expected ${head?.n ?? 'nothing'}`);
        return;
      }
      if (this.discarded.has(s.n)) this.problems.push(`sent discarded ${s.n}`);
      if (s.key !== head.key) this.problems.push(`${s.n} sent under ${s.key}, queued under ${head.key}`);
      if (s.fault === 'ok' || s.fault === 400 || s.fault === 422) {
        if (s.fault !== 'ok') this.refused.add(s.n);
        this.model.shift();
      }
    }
  }

  check(step: string): void {
    const queued = queuedWrites(PATH).map((m) => (m.body as { n: number }).n);
    const expected = this.model.map((e) => e.n);
    if (queued.join() !== expected.join()) this.problems.push(`${step}: queue [${queued}] expected [${expected}]`);
    if (pendingCount() !== expected.length) this.problems.push(`${step}: pending ${pendingCount()} expected ${expected.length}`);
    const landed = this.sent.filter((s) => s.fault === 'ok').map((s) => s.n);
    if (new Set(landed).size !== landed.length) this.problems.push(`${step}: a write landed twice [${landed}]`);
    if (landed.some((n, i) => i > 0 && n < landed[i - 1])) this.problems.push(`${step}: landed out of order [${landed}]`);
  }

  /** The network comes back for good: every write still queued lands, once. */
  async drain(): Promise<void> {
    this.calm = true;
    await this.flush();
    this.check('drain');
    const landed = new Set(this.sent.filter((s) => s.fault === 'ok').map((s) => s.n));
    for (let n = 0; n < this.next; n++) {
      const fate = this.discarded.has(n) || this.refused.has(n);
      if (fate === landed.has(n)) this.problems.push(`drain: ${n} ${fate ? 'discarded or refused, yet landed' : 'never landed'}`);
    }
  }
}

beforeEach(async () => {
  await __resetForTests();
});

test(`${SEQUENCES} random queues replay once, in order, and never send a discarded write (seed ${SEED})`, async () => {
  const pick = pickFrom(SEED);
  const failures: string[] = [];
  for (let s = 0; s < SEQUENCES && failures.length === 0; s++) {
    await __resetForTests();
    const run = new Run(pick);
    const ops: string[] = [];
    const size = pick(SIZES);
    for (let i = 0; i < size; i++) await run.enqueue(i > 0 && pick([false, false, true]));
    run.check('start');
    const steps = pick(STEPS);
    for (let i = 0; i < steps && run.problems.length === 0; i++) {
      const op = pick(OPS);
      ops.push(op);
      if (op === 'enqueue' || op === 'enqueueSameKey') await run.enqueue(op === 'enqueueSameKey');
      else if (op === 'discard' || op === 'discardMissing') await run.discard(op === 'discardMissing');
      else if (op === 'flush') await run.flush();
      else if (op === 'flushAndDiscard') await run.flushAndDiscard();
      else await run.restart();
      run.check(op);
    }
    if (run.problems.length === 0) await run.drain();
    if (run.problems.length > 0) failures.push(`sequence ${s} (size ${size}; ${ops.join(', ')}): ${run.problems[0]}`);
  }
  expect(failures).toEqual([]);
});
