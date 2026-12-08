// PHASE4_ROWS.md row 31, round 272: amendQueued and discardQueued while the stored queue
// cannot be read (src/lib/offline/queue.ts). Each seed stores writes (mostly A's, some B's),
// makes the stored read fail, then makes writes (keepWrite) and amends and discards both
// unread stored writes and writes made since, then retries the read, sometimes while another
// write waits on it. A model says what the queue should hold if every amend and discard took
// effect. The first test holds today; the last two pin what is lost, for Isa (round 272).
import { isDeepStrictEqual } from 'util';
import * as SecureStore from 'expo-secure-store';

import { amendQueued, beginWrite, discardQueued, keepWrite, loadQueue, queuedWrites, setQueueAccount, __resetForTests, __resetMemoryForTests, type QueuedMutation } from '@/lib/offline/queue';
import { pickFrom, type Pick } from './helpers/seededPick';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const SEEDS = 200;
const STORAGE_KEY = 'lume.offline.queue';
const PATH = '/api/food/logs/{id}';
const COUNTS = [0, 1, 2, 3, 4] as const;
const FIELDS = ['calories', 'protein', 'carbs'] as const;
const OPS = ['write', 'amend', 'amend', 'discard'] as const;

type Body = Record<string, unknown>;
type Write = { key: string; owner: 'a' | 'b'; body: Body; edits?: Body };
type Outcome = { actual: Write[]; expected: Write[]; stored: Set<string>; problems: string[] };

const settle = () => new Promise((r) => setImmediate(r));
const realRead = SecureStore.getItemAsync;
const amended = (w: Write, fields: Body): Write => ({ ...w, body: { ...w.body, ...fields }, edits: { ...w.edits, ...fields } });
const shown = (): Write[] =>
  queuedWrites(PATH).map((m) => ({ key: m.idempotencyKey, owner: (m.body as Body).owner as Write['owner'], body: m.body as Body, ...(m.edits ? { edits: m.edits } : {}) }));

/** Makes the stored read fail, hang, or work. */
function readControl() {
  const control = { mode: 'fail' as 'fail' | 'hold' | 'real', release: () => undefined as void };
  jest.spyOn(SecureStore, 'getItemAsync').mockImplementation(async (key, options) => {
    if (control.mode === 'fail') throw new Error('keychain locked');
    if (control.mode === 'hold') await new Promise<void>((release) => (control.release = release));
    return realRead(key, options);
  });
  return control;
}

/** Stores the writes, restarts signed in as A, and leaves the read failing. */
async function storeUnread(writes: Write[]): Promise<ReturnType<typeof readControl>> {
  await __resetForTests();
  await setQueueAccount('a');
  const queued: QueuedMutation[] = writes.map((w) => ({ id: w.key, idempotencyKey: w.key, account: w.owner, path: PATH, body: w.body, createdAt: 0, ...(w.edits ? { edits: w.edits } : {}) }));
  await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(queued));
  const read = readControl();
  __resetMemoryForTests();
  await loadQueue();
  return read;
}

async function runSeed(seed: number): Promise<Outcome> {
  const pick: Pick = pickFrom(seed);
  let values = 0;
  const fields = (): Body => Object.fromEntries(FIELDS.filter(() => pick([true, false])).map((f) => [f, ++values]));
  const stored: Write[] = [];
  for (let i = pick(COUNTS); i > 0; i--) {
    const owner = pick<Write['owner']>(['a', 'a', 'b']);
    stored.push({ key: `s${seed}-${owner}${stored.length}`, owner, body: { owner, ...fields() } });
  }
  const read = await storeUnread(stored);
  const raw = await realRead(STORAGE_KEY);
  const problems: string[] = [];

  // What the queue should hold if nothing is lost: A's unread writes, then those made since.
  let unread = stored.filter((w) => w.owner === 'a');
  let since: Write[] = [];
  let joined: Write[] | null = null;
  const keys = () => [...new Set([...(joined ?? [...unread, ...since]).map((w) => w.key), `n${seed}-${values}`])];

  const write = async (key: string): Promise<void> => {
    const body = { owner: 'a', ...fields() };
    const pending = keepWrite(beginWrite(), PATH, body, key);
    const list = joined ?? since;
    const at = list.findIndex((w) => w.key === key);
    if (at >= 0) list[at] = amended(list[at], body);
    else list.push({ key, owner: 'a', body });
    await pending;
  };

  for (let i = pick([0, 2, 4, 6, 8]); i > 0; i--) {
    const op = pick(OPS);
    const key = pick(keys());
    if (op === 'write') await write(key);
    else if (op === 'amend') {
      const change = fields();
      await amendQueued(key, change);
      const at = since.findIndex((w) => w.key === key);
      if (at >= 0) since[at] = amended(since[at], change);
      else unread = unread.map((w) => (w.key === key ? amended(w, change) : w));
    } else {
      await discardQueued(key);
      since = since.filter((w) => w.key !== key);
      unread = unread.filter((w) => w.key !== key);
    }
  }
  if ((await realRead(STORAGE_KEY)) !== raw) problems.push('the stored writes changed while they could not be read');

  // The read works again; another write may be waiting on it.
  const join = (s: Write): Write => {
    const old = unread.find((w) => w.key === s.key);
    if (!old) return s;
    const edits = old.edits || s.edits ? { ...old.edits, ...s.edits } : undefined;
    return { ...s, body: { ...old.body, ...s.body }, ...(edits ? { edits } : {}) };
  };
  const materialise = () => [...unread.filter((w) => !since.some((s) => s.key === w.key)), ...since.map(join)];
  if (pick([true, false])) {
    read.mode = 'real';
    await loadQueue();
    joined = materialise();
  } else {
    read.mode = 'hold';
    const retried = loadQueue();
    await settle();
    read.mode = 'real';
    joined = materialise();
    const waiting = write(pick(keys()));
    read.release();
    await Promise.all([retried, waiting]);
  }

  const actual = shown();
  __resetMemoryForTests();
  await loadQueue();
  if (!isDeepStrictEqual(shown(), actual)) problems.push('a restart changed the queue');
  if (actual.some((w) => w.owner !== 'a')) problems.push(`A sees B's writes: ${actual.map((w) => w.key)}`);
  if (new Set(actual.map((w) => w.key)).size !== actual.length) problems.push(`a key is queued twice: ${actual.map((w) => w.key)}`);
  return { actual, expected: joined, stored: new Set(stored.map((w) => w.key)), problems };
}

/** Runs every seed and returns the first problem `find` reports. */
async function firstProblem(find: (o: Outcome) => string | undefined): Promise<string[]> {
  for (let seed = 1; seed <= SEEDS; seed++) {
    jest.restoreAllMocks();
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const problem = find(await runSeed(seed));
    if (problem) return [`seed ${seed}: ${problem}`];
  }
  return [];
}

const only = (list: Write[], keep: (w: Write) => boolean) => list.filter(keep);

afterEach(() => jest.restoreAllMocks());

test(`${SEEDS} seeds: an unread queue is never overwritten, shows only A's writes once each, survives a restart, and amends and discards of writes made since take effect`, async () => {
  const failures = await firstProblem(({ actual, expected, stored, problems }) => {
    const fresh = (w: Write) => !stored.has(w.key);
    if (problems.length > 0) return problems[0];
    if (!isDeepStrictEqual(only(actual, fresh), only(expected, fresh))) {
      return `writes made since: ${JSON.stringify(only(actual, fresh))}, expected ${JSON.stringify(only(expected, fresh))}`;
    }
    return undefined;
  });
  expect(failures).toEqual([]);
});

// Round 272, for Isa: amendQueued and discardQueued search only the writes in memory and
// resolve either way, so one of an unread write is lost and its caller is told nothing.
test.failing(`${SEEDS} seeds: an amend or discard of an unread write takes effect once the read recovers`, async () => {
  const failures = await firstProblem(({ actual, expected }) =>
    isDeepStrictEqual(actual, expected) ? undefined : `got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`,
  );
  expect(failures).toEqual([]);
});

// Round 272, for Isa: addUnread keeps only the newer write's edits when it joins two under
// one key, so a stored write's amended edits are dropped.
test.failing(`${SEEDS} seeds: a stored write's amended edits survive a newer write under its key`, async () => {
  const failures: string[] = [];
  for (let seed = 1; seed <= SEEDS && failures.length === 0; seed++) {
    jest.restoreAllMocks();
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const pick = pickFrom(seed);
    const edits = { [pick(FIELDS)]: seed };
    const key = `s${seed}-a0`;
    const read = await storeUnread([{ key, owner: 'a', body: { owner: 'a', ...edits }, edits }]);
    await keepWrite(beginWrite(), PATH, { owner: 'a', [pick(FIELDS)]: seed + 1000 }, key);
    read.mode = 'real';
    await loadQueue();
    const kept = queuedWrites(PATH)[0]?.edits ?? {};
    const lost = Object.keys(edits).filter((field) => !(field in kept));
    if (lost.length > 0) failures.push(`seed ${seed}: edits [${lost}] lost`);
  }
  expect(failures).toEqual([]);
});
