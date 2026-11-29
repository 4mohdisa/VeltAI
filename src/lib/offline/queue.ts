// Offline mutation queue. When a write fails on the network (fetch rejected, not
// a server 4xx), it's queued to secure-store and replayed in order on reconnect.
// Each queued write carries a client-generated idempotency key, so a replay of a
// write that actually reached the server returns the existing row instead of a
// duplicate (backend partial unique index — see 20260718000001).
//
// Size (measured 2026-09-12, the real persisted shapes): one queued food write
// is ~286 bytes and one gym write ~369 (with its exercise steps), so 10 queued
// writes are ~3.1KB, 50 are ~15KB and 100 are ~31KB. The "~2KB" figure this
// comment used to quote was Expo's OLD Android warning; expo-secure-store 56.0.4
// validates no size on either platform, and an iOS Keychain item holds tens of KB
// without complaint. So a realistic backlog — even a week offline — fits, and
// there is no cap or compaction here on purpose.
//
// What is NOT safe to assume is that the write landed: the Keychain can refuse
// (locked device during a background flush, storage full, or an encryption key
// invalidated by a reinstall). persist() therefore checks, because a queue that
// silently failed to persist loses every queued write on the next launch.
import { getItem, setItem } from '@/lib/storage/secureStore';
import { ApiError, INVALID_RESPONSE, replayQueuedPost, isTransient } from '@/lib/api';
import { showToast } from '@/components/display/toastStore';
import i18n from '@/lib/i18n';

const STORAGE_KEY = 'lume.offline.queue';

/** A follow-up POST in a sequenced unit. `{id}` in the path is replaced by the id
 *  the unit's first POST returned. */
export type QueuedStep = { path: string; body?: unknown };

export type QueuedMutation = {
  id: string;
  idempotencyKey: string;
  path: string; //   e.g. '/api/food/logs'
  body: unknown;
  createdAt: number;
  /** The body fields changed since it was queued (amendQueued). */
  edits?: Record<string, unknown>;
  /** The row version the write is based on, for a write its owner sends (onReplay). */
  version?: string;
  // --- sequenced unit (gym: create session → add exercises → complete) ---
  /** Steps that run, in order, only after the first POST succeeded. */
  steps?: QueuedStep[];
  /** Resume state, persisted after the create and after every step: a retry never
   *  re-creates the row and never re-runs a step that already landed. */
  serverId?: string;
  doneSteps?: number;
};

let queue: QueuedMutation[] = [];
let loaded = false;
let flushing: Promise<{ flushed: number; remaining: number }> | null = null;
const listeners = new Set<(count: number) => void>();

// Mutation id → "the server finally took it, here is the row" callback, so an
// optimistic local row can swap in the server id when a queued create lands
// (without it, hydration would show the local row AND the server row).
// ponytail: in-memory only, deliberately. The stores it patches are in-session
// too, so after a restart the hydrator that rebuilds a queued row registers it
// again (whenLanded).
const landedCallbacks = new Map<string, (row: unknown) => void>();

// What to do with the server row of a write that was edited while queued.
let editedLanded: (row: { id: string }, edits: Record<string, unknown>, path: string) => void = () => undefined;

// Who sends the queued writes of a path that is not a plain POST.
type Replay = { send: (m: QueuedMutation) => Promise<void>; independent: boolean };
const replayers = new Map<string, Replay>();

// What to do with a write the server refused for good.
let refused: (m: QueuedMutation, replayed: boolean) => void = () => undefined;

// What to do when a write's row is created on the server.
let created: (m: QueuedMutation) => void = () => undefined;

// Goes up at every sign-out, so a write that was on the wire then is never queued
// for the next account.
let account = 0;

let seq = 0;
/** A fresh idempotency key (or queue id). */
export function newQueueKey(): string {
  return `${Date.now().toString(36)}-${(seq++).toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** By identity, not position: discardQueued can take the head mid-flush. */
function remove(m: QueuedMutation): void {
  queue = queue.filter((other) => other !== m);
}

function notify(): void {
  for (const l of listeners) l(queue.length);
}

let warnedPersistFailed = false;

async function persist(): Promise<void> {
  if (await setItem(STORAGE_KEY, JSON.stringify(queue))) {
    warnedPersistFailed = false;
    return;
  }
  // Once per run of failures: the writes are still in memory and will still be
  // sent this session, but telling the user nothing would be a lie by omission.
  if (!warnedPersistFailed) {
    warnedPersistFailed = true;
    console.warn(`[offline] could not persist ${queue.length} queued write(s) — they will not survive a restart`);
    showToast({
      message: i18n.t('offlineQueue.notPersisted'),
      tone: 'error',
    });
  }
}

/** Hydrate the queue from secure-store (once). Safe to call repeatedly. */
export async function loadQueue(): Promise<void> {
  if (loaded) return;
  loaded = true;
  const raw = await getItem(STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) queue = parsed as QueuedMutation[];
    } catch {
      queue = []; // corrupt payload → start clean
    }
  }
  notify();
}

/** Append a mutation and persist it. Reuses the given key if provided. */
export async function enqueue(path: string, body: unknown, idempotencyKey?: string, version?: string): Promise<QueuedMutation> {
  await loadQueue();
  const m: QueuedMutation = {
    id: newQueueKey(),
    idempotencyKey: idempotencyKey ?? newQueueKey(),
    path,
    body,
    createdAt: Date.now(),
    version,
  };
  queue.push(m);
  await persist();
  notify();
  return m;
}

/** Worth another try. An unreadable 2xx counts here, unlike in isTransient: the
 *  write may not have landed, and the idempotency key makes a replay safe. */
const canReplay = (e: unknown): boolean => isTransient(e) || (e instanceof ApiError && e.code === INVALID_RESPONSE);

/** An expired session says nothing about the write: it can go once the session is back. */
const isSessionExpired = (e: unknown): boolean => e instanceof ApiError && e.status === 401;

/**
 * Run a unit from wherever it left off: the create (at most once), then each
 * remaining step against the id the create returned. Every step shares the unit's
 * idempotency key, so a replayed create is a no-op returning the existing row.
 * Progress is persisted as it goes, so a restart or a second flush resumes here.
 *
 * ponytail: only sessions/food_logs have the dedup index; the exercise/complete
 * endpoints rely on `doneSteps` alone — a step whose response was lost re-posts.
 * Add an idempotency_key to gym_exercises if duplicate exercises ever show up.
 */
async function runUnit(m: QueuedMutation): Promise<unknown> {
  const replay = replayers.get(m.path);
  if (replay) return replay.send(m);
  const steps = m.steps ?? [];
  let row: { id?: string } | null | undefined;
  if (m.serverId === undefined) {
    row = await replayQueuedPost<{ id?: string } | null>(m.path, m.body, m.idempotencyKey);
    const id = row?.id;
    // Set before the check below, so a create that landed is never taken for a refused one.
    m.serverId = id ?? '';
    created(m);
    // No id to address the steps with — permanent. 422, not 5xx: isTransient()
    // must NOT classify this as "try again later" or it would requeue forever.
    if (steps.length > 0 && !id) throw new ApiError(422, 'sequenced create returned no id');
    if (steps.length > 0) await persist();
  }
  for (let i = m.doneSteps ?? 0; i < steps.length; i++) {
    await replayQueuedPost(steps[i].path.replace('{id}', m.serverId), steps[i].body, m.idempotencyKey);
    m.doneSteps = i + 1;
    await persist();
  }
  return row;
}

/**
 * Try a write now; on a TRANSIENT failure (offline, timeout, 5xx from a proxy or
 * a restarting backend, 429), queue it with its idempotency key and resolve null.
 * Only a permanent 4xx re-throws — replaying that would fail identically forever —
 * and an expired session, unless `onExpired` is given: it is queued too, and
 * `onExpired` is called so the caller can say so.
 */
export async function runOrQueue<T>(
  path: string,
  body: unknown,
  onLanded?: (row: T) => void,
  key = newQueueKey(),
  onExpired?: () => void,
): Promise<T | null> {
  const startedBy = account;
  try {
    return await replayQueuedPost<T>(path, body, key);
  } catch (e) {
    const queuedExpired = onExpired !== undefined && isSessionExpired(e);
    if ((canReplay(e) || queuedExpired) && startedBy === account) {
      const m = await enqueue(path, body, key);
      if (onLanded) whenLanded(m, onLanded);
      if (queuedExpired) onExpired();
      return null;
    }
    throw e;
  }
}

/**
 * Like runOrQueue, but for a multi-step sequence that must stay one ordered unit
 * (gym: create session → add exercises → complete), and an expired session queues
 * it too. Queued as a single entry with one shared idempotency key, so a half-run
 * sequence resumes at the right step and can never create a second session.
 */
export async function runOrQueueSequence<T>(
  path: string,
  body: unknown,
  steps: QueuedStep[],
  onLanded?: (row: T) => void,
  key = newQueueKey(),
): Promise<T | null> {
  const startedBy = account;
  const m: QueuedMutation = { id: newQueueKey(), idempotencyKey: key, path, body, createdAt: Date.now(), steps };
  try {
    return (await runUnit(m)) as T;
  } catch (e) {
    await loadQueue();
    if (startedBy !== account) throw e;
    if (!canReplay(e) && !isSessionExpired(e)) {
      if (m.serverId === undefined && e instanceof ApiError && e.status >= 400) refused(m, false);
      throw e;
    }
    queue.push(m); // carries whatever progress runUnit made
    if (onLanded) whenLanded(m, onLanded);
    await persist();
    notify();
    return null;
  }
}

/**
 * Replay queued mutations in order, removing each on success. A TRANSIENT
 * failure stops the run (still offline → retry on the next flush, order
 * preserved). A PERMANENT 4xx is dropped with a toast: replaying it would fail
 * identically forever, and pre-audit it sat at the head of the queue blocking
 * every mutation behind it for the rest of time (audit 2026-08-06).
 * The idempotency key makes replaying an already-applied write a safe no-op.
 * Concurrent callers (reconnect + foreground can fire together) share one run.
 */
export function flush(): Promise<{ flushed: number; remaining: number }> {
  if (!flushing) {
    flushing = runFlush().finally(() => {
      flushing = null;
    });
  }
  return flushing;
}

async function runFlush(): Promise<{ flushed: number; remaining: number }> {
  await loadQueue();
  let flushed = 0;
  let dropped = 0;
  const waiting = new Set<QueuedMutation>();
  for (let m: QueuedMutation | undefined; (m = queue.find((q) => !waiting.has(q))); ) {
    let answer: unknown;
    try {
      answer = await runUnit(m);
    } catch (e) {
      if (canReplay(e) && e instanceof ApiError && replayers.get(m.path)?.independent) {
        waiting.add(m);
        continue;
      }
      if (canReplay(e)) break; // offline / server down — retry next flush
      // Kept for the flush after the refresh. A real sign-out empties the queue
      // (resetRegistry).
      if (isSessionExpired(e)) break;
      // Permanent rejection: drop the poison mutation so everything queued
      // behind it can still sync, and tell the user instead of pretending.
      landedCallbacks.delete(m.id);
      remove(m);
      refused(m, true);
      dropped++;
      await persist();
      notify();
      continue;
    }
    const landed = landedCallbacks.get(m.id);
    landedCallbacks.delete(m.id);
    const row = answer as { id?: string } | null;
    // No id to swap in (a partial answer): the local row keeps its own.
    if (row?.id) {
      landed?.(row);
      if (m.edits) editedLanded({ ...row, id: row.id }, m.edits, m.path);
    }
    remove(m);
    flushed++;
    await persist();
    notify();
  }
  if (dropped > 0) {
    showToast({ message: i18n.t('offlineQueue.discarded', { count: dropped }), tone: 'error' });
  }
  return { flushed, remaining: queue.length };
}

/** The queued writes to any of `paths`, oldest first. Call loadQueue first. */
export function queuedWrites(...paths: string[]): QueuedMutation[] {
  return queue.filter((m) => paths.includes(m.path));
}

/** Run `onLanded` with the server row when this queued write goes through. */
export function whenLanded<T>(m: QueuedMutation, onLanded: (row: T) => void): void {
  landedCallbacks.set(m.id, onLanded as (row: unknown) => void);
}

/** Change the body of a write that has not synced, under the same key. No-op once
 *  it has gone. */
export async function amendQueued(idempotencyKey: string, fields: object): Promise<void> {
  const m = queue.find((q) => q.idempotencyKey === idempotencyKey);
  if (!m) return;
  m.body = { ...(m.body as object), ...fields };
  m.edits = { ...m.edits, ...fields };
  await persist();
}

/** Send the queued writes to `path` with `send` instead of a POST. Its rejection is
 *  treated as the POST's would be. Nothing queued after an `independent` write needs
 *  it, so one the server cannot take yet waits without holding the rest up. */
export function onReplay(path: string, send: Replay['send'], { independent = false } = {}): void {
  replayers.set(path, { send, independent });
}

/** Called with the server's answer to every edited write that lands, and the path
 *  it was sent to. The row may lack
 *  the edits: the key answers with the row an earlier attempt stored, and an edit
 *  can arrive while the write is on the wire. */
export function onEditedLanded(handler: typeof editedLanded): void {
  editedLanded = handler;
}

/** Called once for each write in the queue, or sequence, whose create the server
 *  took, before its steps run. */
export function onCreated(handler: typeof created): void {
  created = handler;
}

/** Called with every queued write dropped because the server refused it, and with a
 *  sequence whose create was refused on its first try. A dropped one with a
 *  `serverId` was created; only a later step of it was refused. A replayed one has
 *  its toast already (runFlush). */
export function onRefused(handler: typeof refused): void {
  refused = handler;
}

/** Drop a write the user took back before it synced. No-op once it has gone.
 *  ponytail: a POST already on the wire still lands; its row shows on the next
 *  refresh and can be deleted there. */
export async function discardQueued(idempotencyKey: string): Promise<void> {
  const m = queue.find((q) => q.idempotencyKey === idempotencyKey);
  if (!m) return;
  remove(m);
  landedCallbacks.delete(m.id);
  await persist();
  notify();
}

/** Current queue depth (for the "N pending" indicator). */
export function pendingCount(): number {
  return queue.length;
}

/** Subscribe to queue-depth changes; fires immediately with the current count. */
export function subscribe(listener: (count: number) => void): () => void {
  listeners.add(listener);
  listener(queue.length);
  return () => {
    listeners.delete(listener);
  };
}

/** Test helper — reset in-memory + persisted state. */
export async function __resetForTests(): Promise<void> {
  queue = [];
  loaded = false;
  flushing = null;
  listeners.clear();
  landedCallbacks.clear();
  account++;
  await persist();
}

/** Test helper — drop in-memory state only (simulates an app restart; the
 *  persisted queue survives and rehydrates on the next loadQueue). */
export function __resetMemoryForTests(): void {
  queue = [];
  loaded = false;
  flushing = null;
  listeners.clear();
}
