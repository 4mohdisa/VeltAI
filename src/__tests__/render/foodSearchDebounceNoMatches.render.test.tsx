// A typed query is loading from the first keystroke, through the 250 ms debounce, until its
// own answer comes back. Before, the debounce read as "not loading, no results", so the Food
// tab flashed "No matches for 'c'" for a search that had not run, and a new query showed the
// last query's empty answer under its own name.
import { useFoodSearch } from '@/lib/data';
import { act, renderScreen } from './helpers';

let hits: unknown[];

beforeEach(() => {
  jest.useFakeTimers();
  hits = [];
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ data: hits, error: null }),
  }));
});
afterEach(() => jest.useRealTimers());

const seen: { isLoading: boolean; results: number }[] = [];
function Probe({ query }: { query: string }) {
  const { isLoading, results } = useFoodSearch(query);
  seen.push({ isLoading, results: results.length });
  return null;
}
const last = () => seen[seen.length - 1];
const answer = () =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(300);
  });

test('the first keystroke is loading during the debounce, not an empty answer', async () => {
  const tree = renderScreen(<Probe query="" />);
  act(() => tree.update(<Probe query="c" />));
  // Was { isLoading: false, results: 0 }: the empty state's "No matches for 'c'".
  expect(last()).toEqual({ isLoading: true, results: 0 });
  await answer();
  expect(last()).toEqual({ isLoading: false, results: 0 });
});

test("a new query does not show the last query's empty answer as its own", async () => {
  const tree = renderScreen(<Probe query="xyz" />);
  await answer();
  expect(last().isLoading).toBe(false);
  act(() => tree.update(<Probe query="xyzw" />));
  expect(last().isLoading).toBe(true);
  await answer();
  expect(last().isLoading).toBe(false);
});

test('a blank query is not loading', () => {
  renderScreen(<Probe query="   " />);
  expect(last().isLoading).toBe(false);
});
