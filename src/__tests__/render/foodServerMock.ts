// Shared fetch stand-in for the save retry render tests: a server that keeps one
// row per Idempotency-Key on POST /api/food/logs and ignores the header on every
// other route (backend/internal/food). The rows a test puts in `rows` are listed by
// GET, or read one at a time, deleted by DELETE, and edited by PATCH, which refuses a stale version with 409.
import type { FoodLog, FoodLogPatch } from '@/lib/api';

/** Longer than the client's 15 second request deadline. */
export const PAST_DEADLINE_MS = 20_000;

type Post = { path: string; key: string | undefined; body: unknown };

export type FoodServer = {
  mode: 'ok' | 'savedThenHangs' | 'down' | 'rejects' | 'expired';
  posts: Post[];
  /** The rows the server holds. */
  saved: Map<string, unknown>;
  rows: FoodLog[];
  patches: FoodLogPatch[];
  /** The ids DELETE was sent for. */
  deletes: string[];
};

const answer = (status: number, data: unknown, error: string | null = null) => ({
  ok: error === null,
  status,
  json: async () => ({ data, error }),
});

function patchRow(server: FoodServer, id: string, { version, ...fields }: FoodLogPatch) {
  const row = server.rows.find((r) => r.id === id);
  if (!row) return answer(404, null, 'not found');
  if (version !== undefined && version !== row.version) return answer(409, null, 'changed since it was read');
  Object.assign(row, fields, { version: `${row.version}+` });
  return answer(200, { ...row });
}

/** Install the server as global fetch. Change `mode` to break or mend it. */
export function installFoodServer(): FoodServer {
  const server: FoodServer = { mode: 'ok', posts: [], saved: new Map(), rows: [], patches: [], deletes: [] };
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname;
    if (init.method === 'GET') {
      const one = server.rows.find((r) => path.endsWith(r.id));
      return answer(200, one ? { ...one } : server.rows.map((r) => ({ ...r })));
    }
    if (init.method === 'DELETE') {
      const id = path.split('/').pop() ?? '';
      server.deletes.push(id);
      if (server.mode === 'down') throw new TypeError('Network request failed');
      const found = server.rows.some((r) => r.id === id);
      server.rows = server.rows.filter((r) => r.id !== id);
      if (server.mode === 'savedThenHangs') return new Promise(() => {});
      return found ? answer(200, { deleted: true }) : answer(404, null, 'not found');
    }
    const key = (init.headers as Record<string, string>)['Idempotency-Key'];
    const body: unknown = JSON.parse(String(init.body));
    if (init.method === 'PATCH') {
      server.patches.push(body as FoodLogPatch);
      if (server.mode === 'down') throw new TypeError('Network request failed');
      const patched = patchRow(server, path.split('/').pop() ?? '', body as FoodLogPatch);
      return server.mode === 'savedThenHangs' ? new Promise(() => {}) : patched;
    }
    server.posts.push({ path, key, body });
    if (server.mode === 'down') throw new TypeError('Network request failed');
    if (server.mode === 'rejects') return answer(400, null, 'bad');
    if (server.mode === 'expired') return answer(401, null, 'unauthorized');
    const id = path === '/api/food/logs' && key ? key : `row-${server.posts.length}`;
    if (!server.saved.has(id)) server.saved.set(id, body);
    if (server.mode === 'savedThenHangs') return new Promise(() => {});
    return answer(201, { id });
  });
  return server;
}

/** Answer the next request with this failure, saving nothing. */
export const answerOnce = (status: number) =>
  (globalThis.fetch as unknown as jest.Mock).mockImplementationOnce(async () => answer(status, null, 'failed'));
