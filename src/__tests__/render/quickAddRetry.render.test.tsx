// PHASE4_ROWS.md row 25: a quick add whose first POST times out is never saved
// twice. The real screen, API client and offline queue run; only fetch is mocked,
// as a server that keeps one row per Idempotency-Key on POST /api/food/logs and
// ignores the header on every other route (backend/internal/food).
import QuickAddScreen from '@/app/food/quick-add';
import { useFoodStore } from '@/lib/data/foodStore';
import { flush, pendingCount, __resetForTests } from '@/lib/offline/queue';
import { act, buttonWithTitle, renderScreen } from './helpers';

/** Longer than the client's 15 second request deadline. */
const PAST_DEADLINE_MS = 20_000;

type Post = { path: string; key: string | undefined; body: unknown };
type Mode = 'ok' | 'savedThenHangs' | 'down' | 'rejects';
let mode: Mode;
let posts: Post[];
let saved: Map<string, unknown>;

beforeEach(async () => {
  jest.useFakeTimers();
  mode = 'ok';
  posts = [];
  saved = new Map();
  await __resetForTests();
  useFoodStore.getState().reset();
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname;
    const key = (init.headers as Record<string, string>)['Idempotency-Key'];
    posts.push({ path, key, body: JSON.parse(String(init.body)) });
    if (mode === 'down') throw new TypeError('Network request failed');
    if (mode === 'rejects') return { ok: false, status: 400, json: async () => ({ data: null, error: 'bad' }) };
    const dedupe = path === '/api/food/logs' && key ? key : `row-${posts.length}`;
    if (!saved.has(dedupe)) saved.set(dedupe, posts[posts.length - 1].body);
    if (mode === 'savedThenHangs') return new Promise(() => {});
    return { ok: true, status: 201, json: async () => ({ data: { id: dedupe }, error: null }) };
  });
});
afterEach(() => jest.useRealTimers());

async function quickAdd() {
  const tree = renderScreen(<QuickAddScreen />);
  await act(async () => {
    (buttonWithTitle(tree, 'Add 250 kcal')!.props.onPress as () => void)();
    await jest.advanceTimersByTimeAsync(PAST_DEADLINE_MS);
  });
}

const replay = () => act(async () => void (await flush()));
const localItems = () => useFoodStore.getState().meals.flatMap((m) => m.items).filter((it) => it.name === 'Quick add');

test('the first POST times out after the server saved it: the retry leaves one saved food', async () => {
  mode = 'savedThenHangs';
  await quickAdd();
  expect(saved.size).toBe(1);
  expect(pendingCount()).toBe(1);

  mode = 'ok';
  await replay();

  expect(posts).toHaveLength(2);
  expect(saved.size).toBe(1);
  expect(posts[0].key).toBeTruthy();
  expect(posts[1]).toEqual(posts[0]);
  expect(pendingCount()).toBe(0);
  expect(localItems()).toHaveLength(1);
});

test('a failed POST is queued once, and neither a failed nor a later flush queues it again', async () => {
  mode = 'down';
  await quickAdd();
  expect(posts).toHaveLength(1);
  expect(pendingCount()).toBe(1);

  await replay(); // still no signal
  expect(pendingCount()).toBe(1);

  mode = 'ok';
  await replay();
  await replay();
  expect(posts).toHaveLength(3); // the tap, the failed replay, the one that landed
  expect(new Set(posts.map((p) => p.key)).size).toBe(1);
  expect(saved.size).toBe(1);
  expect(pendingCount()).toBe(0);
});

test('a save that works posts once, keyed, with the quick add body, and queues nothing', async () => {
  await quickAdd();
  expect(posts).toEqual([
    {
      path: '/api/food/logs',
      key: expect.any(String),
      body: {
        date: useFoodStore.getState().selectedDate,
        meal_type: expect.any(String),
        food_name: 'Quick add',
        calories: 250,
        source: 'quick_add',
      },
    },
  ]);
  expect(pendingCount()).toBe(0);
  expect(localItems()).toHaveLength(1);
});

test('a permanent rejection is not queued and adds no local row', async () => {
  mode = 'rejects';
  await quickAdd();
  expect(posts).toHaveLength(1);
  expect(pendingCount()).toBe(0);
  expect(localItems()).toHaveLength(0);
});
