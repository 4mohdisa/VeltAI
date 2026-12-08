// A backend for the queue fault properties: it stores what it takes, as
// backend/internal/food, scan and gym do, and fails requests as it is told to. Food logs
// and gym sessions are saved once per Idempotency-Key, scan confirms once per scan
// session, and exercises every time they are sent.
import type { FoodLog, FoodLogInput, FoodLogPatch, GymSessionInput, ScanConfirmInput } from '@/lib/api';

/** How a request fails: before the server sees it, or after it was carried out. */
export type Fault = 'lostBefore' | 'lostAfter' | 'hangsBefore' | 'hangsAfter' | 400 | 401 | 403 | 404 | 409 | 422 | 429 | 500 | 503;

export type Write = {
  method: string;
  path: string;
  /** The food or workout it is for. */
  name: string;
  sender: string | null;
  fault?: Fault;
  /** The status the server answered or would have answered with. */
  status: number;
};

export type Workout = { exercises: string[]; completed: boolean };
type Row = FoodLog & { owner: string };
type Answer = { status: number; data?: unknown };

const FOOD = '/api/food/logs';
const CONFIRM = '/api/scan/confirm';
const SESSIONS = '/api/gym/sessions';

// Never restarted: the app remembers a landed id for the whole session.
let ids = 0;
const newId = () => `${String(++ids).padStart(8, '0')}-0000-4000-9000-000000000000`;

export class FaultyServer {
  rows: Row[] = [];
  readonly workouts = new Map<string, Workout>();
  readonly writes: Write[] = [];
  private readonly rowByKey = new Map<string, Row>();
  private readonly workoutByKey = new Map<string, string>();
  private readonly names = new Map<string, string>();

  constructor(
    private readonly day: string,
    private readonly faultFor: (method: string, path: string) => Fault | undefined,
  ) {
    (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string, init: RequestInit) => this.fetch(url, init));
  }

  rowsNamed(name: string): Row[] {
    return this.rows.filter((r) => r.food_name === name);
  }

  /** The food or workout a server id stands for. */
  nameOfId(id: string): string {
    return this.names.get(id) ?? '';
  }

  /** Another device changes a row. */
  editElsewhere(name: string): void {
    for (const row of this.rowsNamed(name)) Object.assign(row, { fat: (row.fat ?? 0) + 1, version: `${row.version}e` });
  }

  private async fetch(url: string, init: RequestInit): Promise<unknown> {
    const method = String(init.method);
    const path = new URL(url).pathname;
    const headers = new Headers(init.headers);
    const sender = headers.get('Authorization')?.replace('Bearer ', '') ?? null;
    if (method === 'GET') return respond(this.read(path, sender));

    const body: unknown = JSON.parse(String(init.body ?? '{}'));
    const key = String(headers.get('Idempotency-Key'));
    const fault = this.faultFor(method, path);
    const write: Write = { method, path, name: this.nameOf(path, body), sender, fault, status: 0 };
    this.writes.push(write);
    if (fault === 'lostBefore') throw new TypeError('Network request failed');
    if (fault === 'hangsBefore') return new Promise(() => undefined);
    if (typeof fault === 'number') {
      write.status = fault;
      return respond({ status: fault });
    }
    const answer = this.carryOut(method, path, body, key, sender ?? '');
    write.status = answer.status;
    if (fault === 'lostAfter') throw new TypeError('Network request failed');
    if (fault === 'hangsAfter') return new Promise(() => undefined);
    return respond(answer);
  }

  private nameOf(path: string, body: unknown): string {
    if (path === FOOD || path === CONFIRM) return (body as FoodLogInput).food_name;
    if (path === SESSIONS) return String((body as GymSessionInput).name);
    return this.nameOfId(path.split('/')[4]);
  }

  private read(path: string, sender: string | null): Answer {
    const own = this.rows.filter((r) => r.owner === sender);
    if (path === FOOD) return { status: 200, data: own.map((r) => ({ ...r })) };
    const one = own.find((r) => path.endsWith(r.id));
    return one ? { status: 200, data: { ...one } } : { status: 404 };
  }

  private carryOut(method: string, path: string, body: unknown, key: string, owner: string): Answer {
    if (method === 'PATCH') return this.patch(path, body as FoodLogPatch);
    if (method === 'DELETE') return this.remove(path);
    if (path === FOOD) return { status: 201, data: { ...this.saveRow(key, body as FoodLogInput, owner) } };
    if (path === CONFIRM) return this.confirm(body as ScanConfirmInput, owner);
    if (path === SESSIONS) return this.startWorkout(key, body as GymSessionInput);
    return this.addToWorkout(path, body as { name?: string });
  }

  private saveRow(key: string, body: FoodLogInput | ScanConfirmInput, owner: string): Row {
    const saved = this.rowByKey.get(key);
    if (saved) return saved;
    const session = (body as ScanConfirmInput).scan_session_id;
    const row: Row = {
      ...(body as FoodLogInput),
      id: newId(),
      owner,
      user_id: owner,
      meal_type: 'Lunch',
      brand: null,
      barcode: null,
      source: session ? 'scan' : 'manual',
      status: 'confirmed',
      ...(session ? { scan_results: { scan_session_id: session } } : {}),
      date: this.day,
      created_at: `${this.day}T02:00:00Z`,
      version: '1',
    } as Row;
    this.rowByKey.set(key, row);
    this.names.set(row.id, row.food_name);
    this.rows.push(row);
    return row;
  }

  /** A row confirmed before is not written again, but the answer is the body sent. */
  private confirm(body: ScanConfirmInput, owner: string): Answer {
    const { id, version } = this.saveRow(`scan ${body.scan_session_id}`, body, owner);
    return { status: 201, data: { ...body, id, version } };
  }

  private patch(path: string, { version, ...fields }: FoodLogPatch): Answer {
    const row = this.rows.find((r) => path.endsWith(r.id));
    if (!row) return { status: 404 };
    if (version !== undefined && version !== row.version) return { status: 409 };
    Object.assign(row, fields, { version: `${row.version}+` });
    return { status: 200, data: { ...row } };
  }

  private remove(path: string): Answer {
    const found = this.rows.some((r) => path.endsWith(r.id));
    this.rows = this.rows.filter((r) => !path.endsWith(r.id));
    return found ? { status: 200, data: { deleted: true } } : { status: 404 };
  }

  private startWorkout(key: string, body: GymSessionInput): Answer {
    const id = this.workoutByKey.get(key) ?? newId();
    if (!this.workoutByKey.has(key)) {
      this.workoutByKey.set(key, id);
      this.names.set(id, String(body.name));
      this.workouts.set(id, { exercises: [], completed: false });
    }
    return { status: 201, data: { id } };
  }

  private addToWorkout(path: string, body: { name?: string }): Answer {
    const workout = this.workouts.get(path.split('/')[4]);
    if (!workout) return { status: 404 };
    if (path.endsWith('/complete')) workout.completed = true;
    else workout.exercises.push(String(body.name));
    return { status: 201, data: { id: newId() } };
  }

  workoutsNamed(name: string): Workout[] {
    return [...this.workouts].filter(([id]) => this.nameOfId(id) === name).map(([, workout]) => workout);
  }
}

const respond = ({ status, data = null }: Answer) => ({
  ok: status < 300,
  status,
  json: async () => ({ data, error: status < 300 ? null : 'failed' }),
});
