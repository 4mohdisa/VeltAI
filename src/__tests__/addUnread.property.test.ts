// PHASE4_ROWS.md row 31, round 271: queued writes read late (src/lib/offline/queue.ts:
// readQueue, addUnread). Each seed stores some writes, makes the stored read fail, makes
// writes since (keepWrite: one queued write per key, as an edit of a row is), may change
// the account the way ClerkBridge and resetAllStores do, then retries the read, which may
// itself arrive late while another write waits on it. Checked against a model, in memory
// and after a restart: no write is lost or doubled, a stored write and one made since under
// its key become one write with the newer fields, an account sees only its own, and the
// stored writes come first, in order.
import * as SecureStore from 'expo-secure-store';

import { beginWrite, closeQueueSession, keepWrite, loadQueue, queuedWrites, setQueueAccount, __resetForTests, __resetMemoryForTests, type QueuedMutation } from '@/lib/offline/queue';
import { pickFrom, type Pick } from './helpers/seededPick';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const SEEDS = 200;
const STORAGE_KEY = 'lume.offline.queue';
const PATH = '/api/food/logs/{id}';
const COUNTS = [0, 1, 2, 3, 4] as const;
const FIELDS = ['calories', 'protein', 'carbs'] as const;
const SWITCHES = ['none', 'toB', 'signOutThenA', 'signOutThenB', 'retrySignedOut'] as const;

type Account = 'a' | 'b';
type Switch = (typeof SWITCHES)[number];
type Body = Record<string, unknown>;
/** A queued write as the model expects it. */
type Write = { key: string; owner: Account; body: Body };

const settle = () => new Promise((r) => setImmediate(r));
const realRead = SecureStore.getItemAsync;

class Run {
  private readonly stored: Write[] = [];
  /** Writes made since, in the order they were first queued, each key once. */
  private readonly since: Write[] = [];
  /** The queue once the read is in: a write then joins one under its key where it stands. */
  private readIn: Write[] | null = null;
  private account: Account | null = 'a';
  private values = 0;
  private read: 'fail' | 'hold' | 'real' = 'fail';
  private release: () => void = () => undefined;
  problems: string[] = [];

  constructor(
    private readonly seed: number,
    private readonly pick: Pick,
    private readonly change: Switch,
  ) {
    jest.spyOn(SecureStore, 'getItemAsync').mockImplementation(async (key, options) => {
      if (this.read === 'fail') throw new Error('keychain locked');
      if (this.read === 'hold') await new Promise<void>((release) => (this.release = release));
      return realRead(key, options);
    });
  }

  private fields(): Body {
    const body: Body = {};
    for (const field of FIELDS) if (this.pick([true, false])) body[field] = ++this.values;
    return body;
  }

  /** Writes left from an earlier launch, A's and some of B's, each under its own key. */
  async store(): Promise<void> {
    const queued: QueuedMutation[] = [];
    for (let i = this.pick(COUNTS); i > 0; i--) {
      const owner = this.pick<Account>(['a', 'a', 'b']);
      const write = { key: `s${this.seed}-${owner}${this.stored.length}`, owner, body: { owner, ...this.fields() } };
      this.stored.push(write);
      queued.push({ id: write.key, idempotencyKey: write.key, account: owner, path: PATH, body: write.body, createdAt: 0 });
    }
    await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(queued));
    __resetMemoryForTests();
    await loadQueue();
  }

  /** An edit of a stored row, or of a new one, as whoever is signed in. */
  async write(): Promise<void> {
    const owner = this.account;
    if (!owner) return;
    const own = [...this.stored, ...this.since].filter((w) => w.owner === owner).map((w) => w.key);
    const key = own.length > 0 && this.pick([true, false]) ? this.pick(own) : `n${this.seed}-${owner}${this.values}`;
    const body = { owner, ...this.fields() };
    const pending = keepWrite(beginWrite(), PATH, body, key);
    const same = (this.readIn ?? this.since).find((w) => w.key === key);
    if (same) same.body = { ...same.body, ...body };
    else (this.readIn ?? this.since).push({ key, owner, body });
    await pending;
  }

  private async signIn(account: Account): Promise<void> {
    this.account = account;
    await setQueueAccount(account);
  }

  private async signOut(): Promise<void> {
    this.account = null;
    await setQueueAccount(null);
    await closeQueueSession();
  }

  /** The account change between the failed read and the retry. */
  async switchAccount(): Promise<void> {
    if (this.change === 'toB') await this.signIn('b');
    else if (this.change !== 'none') await this.signOut();
    if (this.change === 'signOutThenA') await this.signIn('a');
    if (this.change === 'signOutThenB') await this.signIn('b');
  }

  /** The read works again, and may come back only after another write is waiting on it. */
  async retry(): Promise<void> {
    if (this.pick([true, false])) {
      this.read = 'real';
      await loadQueue();
    } else {
      this.read = 'hold';
      const retried = loadQueue();
      await settle();
      this.read = 'real';
      this.readIn = this.expected();
      const waiting = this.write();
      this.release();
      await Promise.all([retried, waiting]);
    }
    if (this.change === 'retrySignedOut') await this.signIn('a');
  }

  /** Stored first, in order, unless one made since took it; then those made since. Every
   *  account's: each sees only its own. */
  private expected(): Write[] {
    if (this.readIn) return this.readIn;
    const taken = (w: Write) => this.since.some((s) => s.key === w.key);
    const merged = this.since.map((s) => {
      const stored = this.stored.find((w) => w.key === s.key);
      return stored ? { ...s, body: { ...stored.body, ...s.body } } : s;
    });
    return [...this.stored.filter((w) => !taken(w)), ...merged];
  }

  check(step: string): void {
    const shown = queuedWrites(PATH).map((m) => ({ key: m.idempotencyKey, body: m.body as Body }));
    const expected = this.expected()
      .filter((w) => w.owner === this.account)
      .map(({ key, body }) => ({ key, body }));
    if (JSON.stringify(shown) !== JSON.stringify(expected)) {
      this.problems.push(`${step}: ${this.account} sees ${JSON.stringify(shown)}, expected ${JSON.stringify(expected)}`);
    }
    const foreign = shown.filter((w) => w.body.owner !== this.account);
    if (foreign.length > 0) this.problems.push(`${step}: ${this.account} sees another account's ${foreign.map((w) => w.key)}`);
  }

  /** The other account signs in after a restart: its writes went when this one signed in. */
  async otherSignsIn(): Promise<void> {
    const other = this.account === 'a' ? 'b' : 'a';
    await this.restart();
    await this.signIn(other);
    const shown = queuedWrites(PATH).map((m) => m.idempotencyKey);
    if (shown.length > 0) this.problems.push(`${other}, signed in after another account, still has [${shown}]`);
  }

  async restart(): Promise<void> {
    __resetMemoryForTests();
    await loadQueue();
  }
}

afterEach(() => jest.restoreAllMocks());

test(`${SEEDS} seeds: writes read late join those made since, once each, in order, for their own account`, async () => {
  const failures: string[] = [];
  for (let seed = 1; seed <= SEEDS && failures.length === 0; seed++) {
    jest.restoreAllMocks();
    await __resetForTests();
    await setQueueAccount('a');
    const pick = pickFrom(seed);
    const change = pick(SWITCHES);
    const run = new Run(seed, pick, change);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    await run.store();
    for (let i = pick(COUNTS); i > 0; i--) await run.write();
    await run.switchAccount();
    for (let i = pick(COUNTS); i > 0; i--) await run.write();
    await run.retry();
    run.check('retried');
    await run.restart();
    run.check('restarted');
    await run.otherSignsIn();
    if (run.problems.length > 0) failures.push(`seed ${seed} (${change}): ${run.problems[0]}`);
  }
  expect(failures).toEqual([]);
});
