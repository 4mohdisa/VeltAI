// PHASE4_ROWS.md row 31: random sequences of food adds, scan confirms, edits, deletes,
// replays, sign outs and sign ins, checked after every step against a model of what the
// queue should hold. Real queue, mutations, store and API client; fetch is mocked
// (foodServerMock.ts), secure-store is the in-memory jest mock. Each step settles
// before the next one starts, and a lost answer is not covered. The last test holds
// answers back instead, so a user can leave while a write is on the wire.
import { setAuthTokenProvider, type FoodLog, type FoodLogInput } from '@/lib/api';
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { deleteFoodItem, editFoodItem, logMeal } from '@/lib/data/mutations';
import { saveScannedItem } from '@/lib/data/scan';
import { __resetForTests, enqueue, flush, pendingCount, setQueueAccount } from '@/lib/offline/queue';
import { installFoodServer, type FoodServer } from './render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const SEED = 20261201;
const SEQUENCES = 400;
const STEPS = 30;
const DAY = '2026-11-30';

const FIELDS = ['calories', 'protein'] as const;
const ACCOUNTS = ['a', 'b'] as const;
const ANSWERS = ['success', 'networkFailure', 'refused'] as const;
const REFUSALS = [400, 403, 422] as const;
const SIGNED_IN = ['add', 'add', 'confirm', 'edit', 'edit', 'edit', 'delete', 'replay', 'replay', 'signOut'] as const;
const SIGNED_OUT = ['replay', 'signIn'] as const;

type Account = (typeof ACCOUNTS)[number];
type Answer = (typeof ANSWERS)[number];
type Pick = <T>(from: readonly T[]) => T;

/** Change numbers by the part of the food they touch. An edit's number is also the
 *  value it writes, and a new food starts with its own number in every field, so a
 *  request shows which changes it carries. */
type Changes = Partial<Record<'create' | 'delete' | (typeof FIELDS)[number], number>>;

type Food = {
  name: string;
  account: Account;
  isScan: boolean;
  created: number;
  /** The id the screen holds. */
  id: string;
  serverId?: string;
  /** On screen, so it can be edited or deleted. */
  shown: boolean;
  /** Its one queued write, if any. */
  queued?: 'create' | 'edit' | 'delete';
  unsent: Changes;
  deleted?: number;
  lastLanded: number;
};

/** mulberry32. */
function pickFrom(seed: number): Pick {
  let state = seed;
  return (from) => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return from[((t ^ (t >>> 14)) >>> 0) % from.length];
  };
}

const settle = () => new Promise((r) => setImmediate(r));

/** The changes a request carries. A scan confirm's edits are always sent again as a
 *  PATCH (onEditedLanded), so they count there and not on the confirm. */
function carriedBy(food: Food, method: string, body: FoodLogInput): Changes {
  if (method === 'DELETE') return { delete: food.deleted };
  const changes: Changes = method === 'POST' ? { create: food.created } : {};
  if (method === 'POST' && food.isScan) return changes;
  for (const field of FIELDS) {
    const value = body[field];
    if (value !== undefined && value !== food.created) changes[field] = value;
  }
  return changes;
}

// Never restarted: the app remembers a landed id for the whole session.
let serverIds = 0;

function savedRow(body: FoodLogInput): FoodLog {
  return {
    id: `${String(++serverIds).padStart(8, '0')}-0000-4000-8000-000000000000`,
    user_id: 'u1',
    date: DAY,
    meal_type: 'Lunch',
    food_name: body.food_name,
    brand: null,
    barcode: null,
    quantity: 100,
    unit: 'g',
    calories: body.calories ?? 0,
    protein: body.protein ?? 0,
    carbs: 0,
    fat: 0,
    fibre: 0,
    source: 'manual',
    created_at: `${DAY}T02:00:00Z`,
    version: '1',
  };
}

class Sequence {
  private readonly server: FoodServer = installFoodServer();
  private readonly savedRows: Record<Account, FoodLog[]> = { a: [], b: [] };
  private readonly foods: Food[] = [];
  private readonly landed = new Set<string>();
  /** The foods with a queued write, oldest write first. */
  private queue: Food[] = [];
  private account: Account | null = 'a';
  private lastChange = 0;
  private answerFor: (food: Food) => Answer = () => 'success';
  private problems: string[] = [];

  constructor(private readonly pick: Pick) {
    const fetchMock = globalThis.fetch as unknown as jest.Mock;
    const serve = fetchMock.getMockImplementation() as (url: string, init: RequestInit) => Promise<unknown>;
    fetchMock.mockImplementation(async (url: string, init: RequestInit) => {
      if (init.method === 'GET') return serve(url, init);
      return this.answerWrite(url, init, () => serve(url, init));
    });
  }

  /** Run one random step and return the operation it drew. */
  async step(): Promise<string> {
    const op = this.pick<(typeof SIGNED_IN)[number] | 'signIn'>(this.account ? SIGNED_IN : SIGNED_OUT);
    const shown = this.foods.filter((f) => f.shown);
    const answer = this.pick(ANSWERS);
    this.answerFor = () => answer;
    if (op === 'replay') await this.replay();
    else if (op === 'signOut') await this.signOut();
    else if (op === 'signIn') await this.signIn(this.pick(ACCOUNTS));
    else if (op === 'add' || op === 'confirm' || shown.length === 0) await this.create(op === 'confirm', answer);
    else if (op === 'edit') await this.edit(this.pick(shown), answer);
    else await this.delete(this.pick(shown), answer);
    return op;
  }

  check(at: string): void {
    expect({ at, problems: this.problems }).toEqual({ at, problems: [] });
    expect({ at, pending: pendingCount() }).toEqual({ at, pending: this.account ? this.queue.length : 0 });
  }

  private async answerWrite(url: string, init: RequestInit, serve: () => Promise<unknown>): Promise<unknown> {
    const body = JSON.parse(String(init.body ?? '{}')) as FoodLogInput;
    const id = url.split('/').pop();
    const food = this.foods.find((f) => (init.method === 'POST' ? f.name === body.food_name : f.serverId === id));
    if (!food) {
      this.problems.push(`unexpected ${init.method} ${url}`);
      return { ok: true, status: 204 };
    }
    const changes = carriedBy(food, String(init.method), body);
    const answer = this.answerFor(food);
    this.recordSend(food, changes, answer);
    if (answer === 'networkFailure') throw new TypeError('Network request failed');
    if (answer === 'refused') {
      return { ok: false, status: this.pick(REFUSALS), json: async () => ({ data: null, error: 'bad' }) };
    }
    if (init.method !== 'POST') return serve();
    const row = savedRow(body);
    food.serverId = row.id;
    this.server.rows.push(row);
    return { ok: true, status: 201, json: async () => ({ data: { ...row }, error: null }) };
  }

  /** Check a request against the model, and take what it landed off the unsent changes. */
  private recordSend(food: Food, changes: Changes, answer: Answer): void {
    const parts = Object.keys(changes) as (keyof Changes)[];
    const numbers = Object.values(changes);
    if (food.account !== this.account) this.problems.push(`${food.name} of ${food.account} was sent by ${this.account}`);
    for (const part of parts) {
      const sent = `${food.name} ${part} ${changes[part]}`;
      if (this.landed.has(sent)) this.problems.push(`${sent} was sent again after a success`);
      if (food.unsent[part] !== changes[part]) this.problems.push(`${sent} was sent, but ${food.unsent[part]} was waiting`);
      if (answer !== 'success') continue;
      this.landed.add(sent);
      delete food.unsent[part];
    }
    if (answer !== 'success') return;
    if (Math.min(...numbers) <= food.lastLanded) this.problems.push(`${food.name} ${numbers} landed after ${food.lastLanded}`);
    food.lastLanded = Math.max(...numbers);
  }

  private enqueue(food: Food, write: Food['queued']): void {
    food.queued = write;
    if (!this.queue.includes(food)) this.queue.push(food);
  }

  private dequeue(food: Food): void {
    food.queued = undefined;
    this.queue = this.queue.filter((f) => f !== food);
  }

  private async create(isScan: boolean, answer: Answer): Promise<void> {
    const created = ++this.lastChange;
    const name = `Food ${created}`;
    const account = this.account ?? 'a';
    const food: Food = { name, account, isScan, created, id: '', shown: answer !== 'refused', unsent: { create: created }, lastLanded: 0 };
    this.foods.push(food);
    const item = { name, quantityG: 100, calories: created, protein: created, carbs: 0, fat: 0 };
    if (isScan) {
      food.id = useFoodStore.getState().logMeal('Lunch', item, 'photo', false, DAY);
      useFoodStore.getState().updateScannedItem(food.id, { status: 'ready' });
      saveScannedItem(food.id);
    } else {
      food.id = logMeal('Lunch', item, 'manual', false, DAY);
    }
    await settle();
    if (answer === 'networkFailure') this.enqueue(food, 'create');
    if (answer === 'refused') food.unsent = {};
  }

  private async edit(food: Food, answer: Answer): Promise<void> {
    const field = this.pick(FIELDS);
    const value = ++this.lastChange;
    food.unsent[field] = value;
    editFoodItem(food.id, { [field]: value });
    await settle();
    if (food.queued === 'create') return;
    if (answer === 'success') this.dequeue(food);
    if (answer === 'networkFailure') this.enqueue(food, 'edit');
    if (answer === 'refused' && !food.queued) food.unsent = {};
  }

  private async delete(food: Food, answer: Answer): Promise<void> {
    const neverSent = food.queued === 'create';
    this.dequeue(food);
    food.deleted = ++this.lastChange;
    food.unsent = neverSent ? {} : { delete: food.deleted };
    food.shown = false;
    deleteFoodItem(food.id);
    await settle();
    if (neverSent) return;
    if (answer === 'networkFailure') this.enqueue(food, 'delete');
    if (answer === 'refused') food.unsent = {};
  }

  /** Each food's write gets its own answer. Two flushes at once share one run. */
  private async replay(): Promise<void> {
    const sendable = this.account ? this.queue : [];
    const answers = new Map(sendable.map((f) => [f, this.pick(ANSWERS)]));
    this.answerFor = (food) => answers.get(food) ?? 'success';
    await Promise.all([flush(), flush()]);
    await settle();
    for (const [food, answer] of answers) {
      if (answer === 'networkFailure') return;
      const write = food.queued;
      this.dequeue(food);
      if (answer === 'success') continue;
      food.unsent = {};
      food.shown = write !== 'create';
    }
  }

  /** The unsent changes wait, off screen, for the same account. */
  private async signOut(): Promise<void> {
    if (this.account) this.savedRows[this.account] = this.server.rows;
    this.account = null;
    this.server.rows = [];
    for (const food of this.foods) food.shown = false;
    await resetAllStores();
    await setQueueAccount(null);
    await settle();
  }

  private async signIn(account: Account): Promise<void> {
    this.account = account;
    this.server.rows = this.savedRows[account];
    for (const food of this.queue.filter((f) => f.account !== account)) {
      this.dequeue(food);
      food.unsent = {};
    }
    await setQueueAccount(account);
    await hydrateFoodLog(DAY);
    for (const { id, name } of useFoodStore.getState().byDate[DAY].flatMap((m) => m.items)) {
      const food = this.foods.find((f) => f.name === name);
      if (food) Object.assign(food, { id, shown: true });
    }
  }
}

test(`${SEQUENCES} random sequences keep the queue's invariants (seed ${SEED})`, async () => {
  for (let index = 0; index < SEQUENCES; index++) {
    await __resetForTests();
    useFoodStore.getState().reset();
    await setQueueAccount('a');
    const sequence = new Sequence(pickFrom(SEED + index));
    for (let step = 0; step < STEPS; step++) {
      const ran = await sequence.step();
      sequence.check(`seed ${SEED}, sequence ${index}, step ${step}: ${ran}`);
    }
  }
}, 60_000);

/** One device on which people leave and come back while requests are on the wire. */
class Visits {
  private account: Account | null = null;
  private lastEntry = 0;
  private readonly owners = new Map<string, Account>();
  private readonly landed: string[] = [];
  /** The entries that must still be sent, by the account they wait for. */
  private waiting: string[] = [];
  private onWire: ((success: boolean) => void)[] = [];
  private problems: string[] = [];

  constructor(private readonly pick: Pick) {
    setAuthTokenProvider(async () => this.account);
    (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(
      (_url: string, init: RequestInit) => new Promise((resolve, reject) => this.hold(new Headers(init.headers), resolve, reject)),
    );
  }

  async step(): Promise<string> {
    const op = this.pick(this.account ? (['queue', 'queue', 'flush', 'answer', 'expire', 'signOut'] as const) : (['flush', 'answer', 'signIn'] as const));
    if (op === 'queue' && this.account) await this.queue(this.account);
    if (op === 'flush') void flush();
    if (op === 'answer') this.onWire.shift()?.(this.pick([true, false]));
    if (op === 'expire') await this.leave({ keepOnboarding: true });
    if (op === 'signOut') await this.leave({});
    if (op === 'signIn') await this.signIn(this.pick(ACCOUNTS));
    await settle();
    return op;
  }

  check(at: string): void {
    expect({ at, problems: this.problems }).toEqual({ at, problems: [] });
  }

  /** Answer everything: what still waits for the last account lands, and only once. */
  async finish(at: string): Promise<void> {
    const account = this.account ?? this.pick(ACCOUNTS);
    if (!this.account) await this.signIn(account);
    const due = this.waiting;
    for (let round = 0; round < 2; round++) {
      void flush();
      await settle();
      while (this.onWire.length > 0) {
        this.onWire.shift()?.(true);
        await settle();
      }
    }
    this.check(at);
    const missing = due.filter((key) => !this.landed.includes(key));
    expect({ at, missing, pending: pendingCount() }).toEqual({ at, missing: [], pending: 0 });
  }

  private hold(headers: Headers, resolve: (res: unknown) => void, reject: (e: Error) => void): void {
    const key = String(headers.get('Idempotency-Key'));
    const sender = headers.get('Authorization');
    const owner = this.owners.get(key);
    if (sender !== `Bearer ${owner}`) this.problems.push(`${key} of ${owner} was sent as ${sender}`);
    if (this.landed.includes(key)) this.problems.push(`${key} was sent again after a success`);
    this.onWire.push((success) => {
      if (!success) return reject(new TypeError('Network request failed'));
      this.landed.push(key);
      resolve({ ok: true, status: 201, json: async () => ({ data: { id: `row ${key}` }, error: null }) });
    });
  }

  private async queue(account: Account): Promise<void> {
    const key = `entry-${++this.lastEntry}`;
    this.owners.set(key, account);
    this.waiting.push(key);
    await enqueue('/api/food/logs', { food_name: key }, key);
  }

  private async leave(purge: { keepOnboarding?: boolean }): Promise<void> {
    await resetAllStores(purge);
    this.account = null;
    await setQueueAccount(null);
  }

  private async signIn(account: Account): Promise<void> {
    this.account = account;
    this.waiting = this.waiting.filter((key) => this.owners.get(key) === account);
    await setQueueAccount(account);
    void flush();
  }
}

test(`${SEQUENCES} random visits send an account's entries once, and never another's (seed ${SEED})`, async () => {
  for (let index = 0; index < SEQUENCES; index++) {
    await __resetForTests();
    const visits = new Visits(pickFrom(SEED + index));
    for (let step = 0; step < STEPS; step++) {
      const ran = await visits.step();
      visits.check(`seed ${SEED}, sequence ${index}, step ${step}: ${ran}`);
    }
    await visits.finish(`seed ${SEED}, sequence ${index}, end`);
  }
}, 60_000);

afterAll(() => setAuthTokenProvider(async () => null));
