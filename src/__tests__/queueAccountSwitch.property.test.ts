// PHASE4_ROWS.md row 31, round 270: account changes while queued gym sequences replay
// (src/lib/offline/queue.ts: runUnit's account check, setQueueAccount, closeQueueSession,
// runFlush). Each seed queues workouts as A, then flushes them against a server that fails
// requests at random, and at a random token read or request (before it goes, or after its
// answer) the account changes the way ClerkBridge and resetAllStores change it: straight to
// B, or a sign-out followed by B, by A again, or by nobody until later. Checked: none of
// A's writes goes out as B; a workout is created once and gets each exercise once, in
// order; A's work is sent once A is back; and it is gone, in storage too, once B signs in.
import { setAuthTokenProvider, setTokenAccount } from '@/lib/api';
import { __resetForTests, __resetMemoryForTests, closeQueueSession, flush, loadQueue, pendingCount, runOrQueueSequence, setQueueAccount } from '@/lib/offline/queue';
import { FaultyServer, type Fault } from './helpers/faultyServer';
import { pickFrom, type Pick } from './helpers/seededPick';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const SEEDS = 200;
const SESSIONS = '/api/gym/sessions';
const WORKOUTS = [1, 2, 3] as const;
const EXERCISE_COUNTS = [0, 1, 2, 3] as const;
// A step carried out with its answer lost is sent again by design (runUnit), so only a
// create, which the server saves once per Idempotency-Key, may be lost after it landed.
const FAULTS: readonly (Fault | undefined)[] = [undefined, undefined, undefined, 'lostBefore', 503, 429];
const CREATE_FAULTS: readonly (Fault | undefined)[] = [...FAULTS, 'lostAfter'];
const SWITCHES = ['toB', 'signOutThenB', 'signOutThenA', 'signOutUntilLater'] as const;
const MOMENTS = ['token', 'beforeRequest', 'afterAnswer'] as const;
const SWITCH_AT = [0, 1, 2, 3, 4, 6, 9, 14, 20, 40] as const;

type Account = 'a' | 'b' | null;
type Switch = (typeof SWITCHES)[number];
type Moment = (typeof MOMENTS)[number];
type Planned = { name: string; exercises: string[] };

class Run {
  private readonly server: FaultyServer;
  private readonly planned: Planned[] = [];
  private signedIn: Account = null;
  private calm = false;
  /** Counts token reads and requests once the replay starts; the first send is not a replay. */
  private events = -1;
  /** Writes made before B signed in: none of A's may follow. */
  private sentBeforeB = -1;
  problems: string[] = [];

  constructor(
    private readonly seed: number,
    private readonly pick: Pick,
    private readonly change: Switch,
    private readonly moment: Moment,
    private readonly at: number,
  ) {
    this.server = new FaultyServer('2026-12-09', (_method, path) =>
      this.calm ? undefined : this.pick(path === SESSIONS ? CREATE_FAULTS : FAULTS),
    );
    const send = globalThis.fetch;
    globalThis.fetch = async (...args: Parameters<typeof fetch>) => {
      await this.event('beforeRequest');
      const answer = await send(...args);
      await this.event('afterAnswer');
      return answer;
    };
    setAuthTokenProvider(async () => {
      await this.event('token');
      return this.signedIn;
    });
  }

  private async event(moment: Moment): Promise<void> {
    if (this.events < 0 || moment !== this.moment || this.events++ !== this.at) return;
    await this.signOut();
    if (this.change === 'toB' || this.change === 'signOutThenB') {
      await this.signIn('b');
      // The request held here left with A's token: it is on the wire, not a new write.
      if (moment === 'beforeRequest') this.sentBeforeB++;
    } else if (this.change === 'signOutThenA') await this.signIn('a');
  }

  /** ClerkBridge: whose token it is, then the queue's account, then a flush. */
  async signIn(account: 'a' | 'b'): Promise<void> {
    if (account === 'b') this.sentBeforeB = this.server.writes.length;
    this.signedIn = account;
    setTokenAccount(account);
    await setQueueAccount(account);
    void flush();
  }

  /** ClerkBridge and resetAllStores. A switch straight to B has no sign-out. */
  private async signOut(): Promise<void> {
    if (this.change === 'toB') return;
    this.signedIn = null;
    setTokenAccount(null);
    await setQueueAccount(null);
    await closeQueueSession();
  }

  async queue(): Promise<void> {
    this.signedIn = 'a';
    setTokenAccount('a');
    await setQueueAccount('a');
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
  }

  async flushWithSwitch(): Promise<void> {
    this.events = 0;
    await flush();
    // A sign-in during the run joins it; one after it starts the next.
    await flush();
  }

  /** The network comes back, and whoever is signed in flushes; then A is back, after a
   *  restart from storage. */
  async finish(): Promise<void> {
    this.calm = true;
    await flush();
    if (pendingCount() !== 0) this.problems.push(`${this.signedIn ?? 'nobody'} still has ${pendingCount()} queued`);
    const bSignedIn = this.sentBeforeB >= 0;
    __resetMemoryForTests();
    await loadQueue();
    if (this.signedIn !== 'a') {
      if (this.signedIn === 'b') await this.signOut();
      await this.signIn('a');
    }
    await flush();
    this.check(bSignedIn);
  }

  private check(bSignedIn: boolean): void {
    for (const write of this.server.writes) {
      if (write.sender === 'b') this.problems.push(`${write.name} went out as B (${write.path})`);
    }
    if (bSignedIn && this.server.writes.slice(this.sentBeforeB).some((w) => w.sender === 'a' && w.status > 0 && w.status < 300)) {
      this.problems.push('A wrote after B signed in, so its work was not cleared');
    }
    for (const { name, exercises } of this.planned) {
      const workouts = this.server.workoutsNamed(name);
      if (workouts.length > 1) this.problems.push(`${name} created ${workouts.length} times`);
      const sent = workouts[0]?.exercises ?? [];
      if (sent.join() !== exercises.slice(0, sent.length).join()) this.problems.push(`${name} got [${sent}], planned [${exercises}]`);
      const finished = sent.length === exercises.length && workouts[0]?.completed;
      if (!bSignedIn && !finished) this.problems.push(`${name} lost steps: got [${sent}], completed ${workouts[0]?.completed ?? false}`);
    }
  }
}

beforeEach(async () => {
  await __resetForTests();
});

afterAll(() => {
  setAuthTokenProvider(async () => null);
  setTokenAccount(null);
});

test(`${SEEDS} seeds: an account change mid-replay never sends A's work as B, keeps it for A, and sends nothing twice`, async () => {
  const failures: string[] = [];
  for (let seed = 1; seed <= SEEDS && failures.length === 0; seed++) {
    await __resetForTests();
    setTokenAccount(null);
    const pick = pickFrom(seed);
    const change = pick(SWITCHES);
    const moment = pick(MOMENTS);
    const at = pick(SWITCH_AT);
    const run = new Run(seed, pick, change, moment, at);
    await run.queue();
    await run.flushWithSwitch();
    await run.finish();
    if (run.problems.length > 0) failures.push(`seed ${seed} (${change} at ${moment} ${at}): ${run.problems[0]}`);
  }
  expect(failures).toEqual([]);
});
