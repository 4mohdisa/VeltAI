// Shared fetch stand-in for the save retry render tests: a server that keeps one
// row per Idempotency-Key on POST /api/food/logs and ignores the header on every
// other route (backend/internal/food).

/** Longer than the client's 15 second request deadline. */
export const PAST_DEADLINE_MS = 20_000;

type Post = { path: string; key: string | undefined; body: unknown };

export type FoodServer = {
  mode: 'ok' | 'savedThenHangs' | 'down' | 'rejects' | 'expired';
  posts: Post[];
  /** The rows the server holds. */
  saved: Map<string, unknown>;
};

/** Install the server as global fetch. Change `mode` to break or mend it. */
export function installFoodServer(): FoodServer {
  const server: FoodServer = { mode: 'ok', posts: [], saved: new Map() };
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname;
    const key = (init.headers as Record<string, string>)['Idempotency-Key'];
    const body: unknown = JSON.parse(String(init.body));
    server.posts.push({ path, key, body });
    if (server.mode === 'down') throw new TypeError('Network request failed');
    if (server.mode === 'rejects') return { ok: false, status: 400, json: async () => ({ data: null, error: 'bad' }) };
    if (server.mode === 'expired') return { ok: false, status: 401, json: async () => ({ data: null, error: 'unauthorized' }) };
    const id = path === '/api/food/logs' && key ? key : `row-${server.posts.length}`;
    if (!server.saved.has(id)) server.saved.set(id, body);
    if (server.mode === 'savedThenHangs') return new Promise(() => {});
    return { ok: true, status: 201, json: async () => ({ data: { id }, error: null }) };
  });
  return server;
}

/** Answer the next request with this failure, saving nothing. */
export const answerOnce = (status: number) =>
  (globalThis.fetch as unknown as jest.Mock).mockImplementationOnce(async () => ({
    ok: false,
    status,
    json: async () => ({ data: null, error: 'failed' }),
  }));
