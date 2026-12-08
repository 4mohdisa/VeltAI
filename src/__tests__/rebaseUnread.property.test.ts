// PHASE4_ROWS.md row 31, round 273: rebaseQueued while the stored queue cannot be read
// (src/lib/offline/queue.ts). Each seed stores writes (mostly A's, some B's), restarts signed
// in as A with the read failing, makes writes since (keepWrite, some under a stored write's
// key), then rebases unread writes, writes made since and keys never queued. The read is then
// retried, sometimes while another write waits on it. The model joins a stored write and one
// made since under its key as addUnread does: the stored version, both tries.
import { isDeepStrictEqual } from 'util';

import { beginWrite, keepWrite, loadQueue, queuedWrites, rebaseQueued, __resetMemoryForTests, type QueuedMutation } from '@/lib/offline/queue';
import { pickFrom, type Pick } from './helpers/seededPick';
import { QUEUE_STORAGE_KEY, realRead, storeUnread } from './helpers/unreadQueue';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const SEEDS = 200;
const PATH = '/api/food/logs/{id}';
const COUNTS = [0, 1, 2, 3, 4] as const;
const SINCE = [0, 1, 2, 3] as const;
const REBASES = [0, 1, 2, 3, 4, 5, 6] as const;
const BASES = ['version', 'tries', 'both'] as const;

type Owner = 'a' | 'b';
type Base = { version?: QueuedMutation['version']; tries?: QueuedMutation['tries'] };
type Write = { key: string; owner: Owner; body: Record<string, unknown> } & Base;
type Outcome = { actual: Write[]; expected: Write[]; stored: Set<string>; problems: string[] };

const settle = () => new Promise((r) => setImmediate(r));
/** An empty tries list says the same as none. */
const tidy = ({ version, tries, ...w }: Write): Write => ({ ...w, ...(version ? { version } : {}), ...(tries?.length ? { tries } : {}) });
const shown = (): Write[] =>
  queuedWrites(PATH).map((m) =>
    tidy({ key: m.idempotencyKey, owner: (m.body as Write['body']).owner as Owner, body: m.body as Write['body'], version: m.version, tries: m.tries }),
  );

async function runSeed(seed: number): Promise<Outcome> {
  const pick: Pick = pickFrom(seed);
  let n = 0;
  const base = (): Base => {
    const kind = pick(BASES);
    return { ...(kind !== 'tries' ? { version: `v${++n}` } : {}), ...(kind !== 'version' ? { tries: [`t${++n}`] } : {}) };
  };
  const stored: Write[] = [];
  for (let i = pick(COUNTS); i > 0; i--) {
    const owner = pick<Owner>(['a', 'a', 'b']);
    stored.push({ key: `s${seed}-${owner}${stored.length}`, owner, body: { owner, n: ++n }, ...base() });
  }
  const read = await storeUnread(stored.map((w) => ({ id: w.key, idempotencyKey: w.key, account: w.owner, path: PATH, body: w.body, createdAt: 0, version: w.version, tries: w.tries })));
  const raw = await realRead(QUEUE_STORAGE_KEY);
  const problems: string[] = [];

  const unread = stored.filter((w) => w.owner === 'a');
  const since: Write[] = [];
  let joined: Write[] | null = null;
  const keys = () => [...new Set([...unread, ...since].map((w) => w.key)), `n${seed}-${n}`];

  const write = async (key: string): Promise<void> => {
    const body = { owner: 'a', n: ++n };
    const version = `w${n}`;
    const pending = keepWrite(beginWrite(), PATH, body, key, version);
    const list = joined ?? since;
    const same = list.find((w) => w.key === key);
    if (same) same.body = { ...same.body, ...body };
    else list.push({ key, owner: 'a', body, version });
    await pending;
  };

  for (let i = pick(SINCE); i > 0; i--) await write(pick(keys()));
  for (let i = pick(REBASES); i > 0; i--) {
    const key = pick(keys());
    const change = base();
    await rebaseQueued(key, change);
    const target = since.find((w) => w.key === key) ?? unread.find((w) => w.key === key);
    if (target) Object.assign(target, change);
  }
  if ((await realRead(QUEUE_STORAGE_KEY)) !== raw) problems.push('the stored writes changed while they could not be read');

  const materialise = (): Write[] => {
    const twin = (s: Write) => unread.find((w) => w.key === s.key);
    const join = (s: Write): Write => {
      const old = twin(s);
      return old ? { ...s, body: { ...old.body, ...s.body }, version: old.version, tries: [...(old.tries ?? []), ...(s.tries ?? [])] } : s;
    };
    return [...unread.filter((w) => !since.some((s) => s.key === w.key)), ...since.map(join)];
  };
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
  return { actual, expected: joined.map(tidy), stored: new Set(stored.map((w) => w.key)), problems };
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

afterEach(() => jest.restoreAllMocks());

test(`${SEEDS} seeds: while the read fails, stored writes stay as they are, A sees only its own once each, a restart changes nothing, and rebases of writes made since take effect`, async () => {
  const failures = await firstProblem(({ actual, expected, stored, problems }) => {
    const fresh = (w: Write) => !stored.has(w.key);
    if (problems.length > 0) return problems[0];
    const got = actual.filter(fresh);
    const want = expected.filter(fresh);
    return isDeepStrictEqual(got, want) ? undefined : `writes made since: ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`;
  });
  expect(failures).toEqual([]);
});

// Round 273, for Isa: rebaseQueued looks up writes in memory only, as amendQueued and
// discardQueued do, and resolves either way: a rebase of a write still unread is lost and
// its caller is told nothing. First failing seed: 2 (s2-a2 keeps its stored v7).
test.failing(`${SEEDS} seeds: a rebase of an unread write takes effect once the read recovers`, async () => {
  const failures = await firstProblem(({ actual, expected }) =>
    isDeepStrictEqual(actual, expected) ? undefined : `got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`,
  );
  expect(failures).toEqual([]);
});
