// PHASE4_ROWS.md row 31: random sequences of food, scan and workout writes whose requests
// are refused, lost, or never answered, through restarts, sign outs and sign ins. Real
// queue, mutations, stores and API client; the backend is helpers/faultyServer.ts, the
// clock is fake and secure-store is the in-memory jest mock. Each step settles before
// the next one starts; queueProperties.test.ts covers a user leaving mid-request.
import { setAuthTokenProvider } from '@/lib/api';
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { useFoodStore } from '@/lib/data/foodStore';
import { useGymStore } from '@/lib/data/gymStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { deleteFoodItem, editFoodItem, logGymSession, logMeal } from '@/lib/data/mutations';
import { saveScannedItem } from '@/lib/data/scan';
import { __resetForTests, __resetMemoryForTests, flush, loadQueue, pendingCount, setQueueAccount, type QueuedMutation } from '@/lib/offline/queue';
import { getItem } from '@/lib/storage/secureStore';
import { FaultyServer, type Fault, type Write } from './helpers/faultyServer';
import { pickFrom, type Pick } from './helpers/seededPick';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const SEED = 20261201;
const SEQUENCES = 300;
const STEPS = 30;
const DAY = '2026-11-30';
const PAST_DEADLINE_MS = 20_000;

const ACCOUNTS = ['a', 'b'] as const;
const FIELDS = ['calories', 'protein'] as const;
const EXERCISES = ['Squat', 'Bench'];
const LOST: readonly Fault[] = ['lostBefore', 'lostAfter', 'hangsBefore', 'hangsAfter', 401];
const BUSY: readonly Fault[] = [429, 500, 503];
const REFUSED: readonly Fault[] = [400, 403, 404, 409, 422];
const FAULTS = [undefined, undefined, undefined, ...LOST, ...BUSY, ...REFUSED];
const SIGNED_IN = [
  'add', 'add', 'confirm', 'workout', 'edit', 'edit', 'edit', 'delete',
  'flush', 'flush', 'flush', 'refresh', 'restart', 'editElsewhere', 'expire', 'signOut',
] as const;
const SIGNED_OUT = ['flush', 'restart', 'signIn'] as const;

type Account = (typeof ACCOUNTS)[number];
type Item = {
  name: string;
  account: Account;
  kind: 'food' | 'workout';
  /** The id the screen holds, while it is there. */
  id?: string;
  wanted: Partial<Record<(typeof FIELDS)[number], number>>;
  deleted: boolean;
  /** The server may hold less than was asked: it refused something, the row was changed
   *  elsewhere, or another account signed in. */
  excused: boolean;
  /** Its row was changed elsewhere, so an edit may be refused for good. */
  mayConflict: boolean;
  /** An edit was carried out, and the answer lost: the next send may meet a 409, and must
   *  land all the same. */
  hasLostEdit: boolean;
  /** Its create was carried out, and the answer lost. */
  maybeLanded: boolean;
  /** An exercise was carried out, and the answer lost: it is sent again (runUnit). */
  repeatsSteps: boolean;
};

const settle = () => new Promise((r) => setImmediate(r));
const isOneOf = (faults: readonly Fault[], fault?: Fault) => fault !== undefined && faults.includes(fault);
const isApplied = ({ fault }: Write) => fault === 'lostAfter' || fault === 'hangsAfter';
const CREATES = ['/api/food/logs', '/api/scan/confirm', '/api/gym/sessions'];
const isCreate = ({ path }: { path: string }) => CREATES.includes(path);

class Faults {
  private readonly server: FaultyServer;
  private readonly items: Item[] = [];
  private account: Account | null = 'a';
  private lastChange = 0;
  private calm = false;
  private problems: string[] = [];

  constructor(private readonly pick: Pick) {
    this.server = new FaultyServer(DAY, () => (this.calm ? undefined : this.pick(FAULTS)));
    setAuthTokenProvider(async () => this.account);
  }

  /** Run one random step, check what it left, and return its name. */
  async step(): Promise<string> {
    const op = this.pick<(typeof SIGNED_IN)[number] | 'signIn'>(this.account ? SIGNED_IN : SIGNED_OUT);
    const queuedBefore = await this.storedNames();
    this.server.writes.length = 0;
    await this.run(op);
    await this.drain();
    if (op === 'refresh') await this.refresh();
    await this.judge(op, queuedBefore);
    return op;
  }

  check(at: string): void {
    expect({ at, problems: this.problems }).toEqual({ at, problems: [] });
  }

  /** Everything works again: what the signed in user is owed lands, once. */
  async finish(): Promise<void> {
    this.calm = true;
    if (!this.account) await this.signIn(this.pick(ACCOUNTS));
    for (let round = 0; round < 3; round++) {
      const queuedBefore = await this.storedNames();
      this.server.writes.length = 0;
      void flush();
      await this.drain();
      await this.judge('flush', queuedBefore);
    }
    if (pendingCount() > 0) this.problems.push(`${pendingCount()} writes never left the queue`);
    for (const item of this.items) {
      if (item.account !== this.account || item.excused) continue;
      if (item.kind === 'workout') this.judgeWorkout(item);
      else this.judgeFood(item);
    }
  }

  private async run(op: (typeof SIGNED_IN)[number] | 'signIn'): Promise<void> {
    const shown = this.items.filter((i) => i.id !== undefined);
    if (op === 'signIn') await this.signIn(this.pick(ACCOUNTS));
    else if (op === 'flush') void Promise.all([flush(), flush()]);
    else if (op === 'restart') await this.restart();
    else if (op === 'signOut') await this.leave({});
    else if (op === 'expire') await this.leave({ keepOnboarding: true });
    else if (op === 'workout') this.logWorkout();
    else if (op === 'editElsewhere') await this.editElsewhere();
    else if (op === 'edit' && shown.length > 0) this.edit(this.pick(shown));
    else if (op === 'delete' && shown.length > 0) this.delete(this.pick(shown));
    else if (op !== 'refresh') this.addFood(op === 'confirm');
  }

  /** Let every request be answered, or meet its deadline. */
  private async drain(): Promise<void> {
    for (let sent = -1; sent !== this.server.writes.length; ) {
      sent = this.server.writes.length;
      await settle();
      await jest.advanceTimersByTimeAsync(PAST_DEADLINE_MS);
      await settle();
    }
  }

  private async stored(): Promise<QueuedMutation[]> {
    return JSON.parse((await getItem('lume.offline.queue')) ?? '[]') as QueuedMutation[];
  }

  private nameOf(m: QueuedMutation): string {
    const body = m.body as { food_name?: string; name?: string; id?: string };
    if (isCreate(m)) return body.food_name ?? body.name ?? '';
    return this.server.nameOfId(m.path.endsWith('#delete') ? (body.id ?? '') : m.idempotencyKey);
  }

  private async storedNames(): Promise<string[]> {
    return (await this.stored()).map((m) => this.nameOf(m));
  }

  private async judge(op: string, queuedBefore: string[]): Promise<void> {
    const stored = await this.stored();
    const queued = stored.map((m) => this.nameOf(m));
    const queuedCreates = stored.filter(isCreate).map((m) => this.nameOf(m));
    const lastWrite = new Map(this.server.writes.map((w) => [w.name, w]));
    for (const item of this.items) {
      const { name } = item;
      const copies = item.kind === 'workout' ? this.server.workoutsNamed(name).length : this.server.rowsNamed(name).length;
      if (copies > 1) this.problems.push(`${name} was created ${copies} times`);
      if (queuedCreates.filter((n) => n === name).length > 1) this.problems.push(`${name} is queued twice`);
      for (const write of this.server.writes) if (write.name === name) this.noteWrite(item, write);
      const last = lastWrite.get(name);
      if (last) this.judgeLast(item, last, { op, isQueued: queued.includes(name), wasQueued: queuedBefore.includes(name) });
    }
    if (op !== 'signIn') return;
    for (const m of stored) if (m.account !== this.account) this.problems.push(`${this.nameOf(m)} of ${m.account} is still on the device`);
  }

  private noteWrite(item: Item, write: Write): void {
    if (write.sender !== item.account) this.problems.push(`${item.name} of ${item.account} was sent as ${write.sender}`);
    if (isCreate(write)) item.maybeLanded = isApplied(write) || (item.maybeLanded && write.fault !== undefined);
    else if (item.kind === 'workout' && isApplied(write)) item.repeatsSteps = true;
    else if (write.method === 'PATCH' && isApplied(write)) item.hasLostEdit = true;
    if (isOneOf(REFUSED, write.fault)) {
      item.excused = true;
      if (isCreate(write)) item.id = undefined;
    } else if (write.method === 'PATCH' && write.status === 409 && !isApplied(write)) {
      if (!item.mayConflict && !item.hasLostEdit) this.problems.push(`${item.name} conflicted with an answered edit`);
      if (item.mayConflict) item.excused = true;
    }
  }

  private judgeLast(item: Item, write: Write, { op, isQueued, wasQueued }: { op: string; isQueued: boolean; wasQueued: boolean }): void {
    const what = `${item.name} (${write.method} ${write.fault})`;
    const isPost = write.method === 'POST';
    // A first try of an edit or delete the server was too busy for is not queued
    // (foodOfflineEdit, foodOfflineDelete).
    const wasWaiting = wasQueued && (write.method === 'PATCH' || op === 'flush');
    const mustStay = isOneOf(LOST, write.fault) || (isOneOf(BUSY, write.fault) && (isPost || wasWaiting));
    if (mustStay && !isQueued) this.problems.push(`${what} was lost`);
    if (isOneOf(BUSY, write.fault) && !isQueued) item.excused = true;
    // One already queued waits for the replay to be refused.
    const mustGo = isOneOf(REFUSED, write.fault) && (isPost || op === 'flush' || !wasQueued);
    if (mustGo && isQueued) this.problems.push(`${what} was kept`);
  }

  private judgeFood(item: Item): void {
    if (item.deleted && item.maybeLanded) return;
    const rows = this.server.rowsNamed(item.name);
    const held = rows.map((r) => ({ calories: r.calories, protein: r.protein }));
    const wanted = item.deleted ? [] : [item.wanted];
    if (JSON.stringify(held) !== JSON.stringify(wanted)) {
      this.problems.push(`${item.name} should be ${JSON.stringify(wanted)} and is ${JSON.stringify(held)}`);
    }
  }

  private judgeWorkout(item: Item): void {
    const workouts = this.server.workoutsNamed(item.name);
    const exercises = workouts.map((w) => (item.repeatsSteps ? [...new Set(w.exercises)] : w.exercises));
    const landed = JSON.stringify(exercises) === JSON.stringify([EXERCISES]) && workouts[0].completed;
    if (!landed) this.problems.push(`${item.name} is ${JSON.stringify(workouts)}`);
  }

  private track(kind: Item['kind'], name: string, wanted: Item['wanted'] = {}): Item {
    const item: Item = {
      name, kind, wanted, account: this.account ?? 'a',
      deleted: false, excused: false, mayConflict: false, hasLostEdit: false, maybeLanded: false, repeatsSteps: false,
    };
    this.items.push(item);
    return item;
  }

  private addFood(isScan: boolean): void {
    const value = ++this.lastChange;
    const name = `Food ${value}`;
    const item = this.track('food', name, { calories: value, protein: value });
    const food = { name, quantityG: 100, calories: value, protein: value, carbs: 0, fat: 0 };
    if (!isScan) {
      item.id = logMeal('Lunch', food, 'manual', false, DAY);
      return;
    }
    item.id = useFoodStore.getState().logMeal('Lunch', food, 'photo', false, DAY);
    useFoodStore.getState().updateScannedItem(item.id, { status: 'ready', scanSessionId: `scan of ${name}` });
    saveScannedItem(item.id);
  }

  private edit(item: Item): void {
    const field = this.pick(FIELDS);
    item.wanted[field] = ++this.lastChange;
    editFoodItem(item.id ?? '', { [field]: item.wanted[field] });
  }

  private delete(item: Item): void {
    item.deleted = true;
    deleteFoodItem(item.id ?? '');
    item.id = undefined;
  }

  private logWorkout(): void {
    const { name } = this.track('workout', `Workout ${++this.lastChange}`);
    logGymSession({ durationMin: 30 }, { name, exercises: EXERCISES.map((e) => ({ name: e })), completionRate: 1 });
  }

  private async editElsewhere(): Promise<void> {
    const queued = await this.storedNames();
    const landed = this.items.filter((i) => !queued.includes(i.name) && this.server.rowsNamed(i.name).length > 0);
    if (landed.length === 0) return;
    const item = this.pick(landed);
    item.mayConflict = true;
    this.server.editElsewhere(item.name);
  }

  /** Read the day: each queued create is shown once, through queuedCreates. */
  private async refresh(): Promise<void> {
    await hydrateFoodLog(DAY);
    const shown = this.shownFoods();
    for (const m of await this.stored()) {
      if (!isCreate(m) || m.path === '/api/gym/sessions' || m.account !== this.account) continue;
      const copies = shown.filter((it) => it.queueKey === m.idempotencyKey).length;
      if (copies !== 1) this.problems.push(`${this.nameOf(m)} is queued once and shown ${copies} times`);
    }
    for (const item of this.items) {
      const copies = shown.filter((it) => it.name === item.name).length;
      if (copies > 1 && !item.maybeLanded) this.problems.push(`${item.name} is shown ${copies} times`);
    }
  }

  private shownFoods() {
    return (useFoodStore.getState().byDate[DAY] ?? []).flatMap((m) => m.items);
  }

  /** Read the log into empty stores, and take the ids it shows. */
  private async reload(): Promise<void> {
    for (const item of this.items) item.id = undefined;
    await loadQueue();
    if (!this.account) return;
    await this.refresh();
    for (const { name, id, queueKey } of this.shownFoods()) {
      const item = this.items.find((i) => i.name === name && !i.deleted);
      if (item && (item.id === undefined || queueKey)) item.id = id;
    }
  }

  private async restart(): Promise<void> {
    __resetMemoryForTests();
    useFoodStore.getState().reset();
    useGymStore.getState().reset();
    await this.reload();
  }

  private async leave(purge: { keepOnboarding?: boolean }): Promise<void> {
    await resetAllStores(purge);
    this.account = null;
    await setQueueAccount(null);
    for (const item of this.items) item.id = undefined;
  }

  private async signIn(account: Account): Promise<void> {
    const dropped = (await this.stored()).filter((m) => m.account !== account).map((m) => this.nameOf(m));
    for (const item of this.items) if (dropped.includes(item.name)) item.excused = true;
    this.account = account;
    await setQueueAccount(account);
    await this.reload();
  }
}

test(`${SEQUENCES} random sequences of failing requests lose, repeat and leak nothing (seed ${SEED})`, async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 9, 0), doNotFake: ['setImmediate', 'nextTick', 'queueMicrotask'] });
  for (let index = 0; index < SEQUENCES; index++) {
    await __resetForTests();
    useFoodStore.getState().reset();
    useGymStore.getState().reset();
    await setQueueAccount('a');
    const faults = new Faults(pickFrom(SEED + index));
    for (let step = 0; step < STEPS; step++) {
      const ran = await faults.step();
      faults.check(`seed ${SEED}, sequence ${index}, step ${step}: ${ran}`);
    }
    await faults.finish();
    faults.check(`seed ${SEED}, sequence ${index}, end`);
  }
}, 120_000);

afterAll(() => {
  jest.useRealTimers();
  setAuthTokenProvider(async () => null);
});
