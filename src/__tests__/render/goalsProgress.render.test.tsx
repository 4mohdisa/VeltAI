// Row 39: Your progress on the Goals screen (src/app/profile/goals.tsx). The logged
// weights from GET /api/body-weight as a line. Loading, error, empty and data, and what was
// read staying through a read again and a failed one.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GoalsScreen from '@/app/profile/goals';
import { useUserStore } from '@/lib/data/userStore';
import en from '@/lib/i18n/locales/en.json';
import { useSettingsStore } from '@/lib/settings/store';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, allText, findAll, renderScreen } from './helpers';

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null, // found by its props, see `skeleton`
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const json = (data: unknown, status = 200) =>
  Promise.resolve({ ok: status < 300, status, json: async () => ({ data, error: status < 300 ? null : 'error' }) });

const row = (date: string, weight: number, unit = 'kg') => ({
  id: date, user_id: 'u1', date, weight, unit, notes: null, created_at: `${date}T00:00:00Z`,
});

let weights: unknown;
let listStatus: number;
let lists: number;
// A held read stays open until answered, so the loading state can be read.
let held: (() => void)[];
let hold: boolean;
const mockFetch = jest.fn((url: string) => {
  if (!url.includes('/api/body-weight')) return json({});
  lists += 1;
  const answer = () => (listStatus < 300 ? json(weights) : json(null, listStatus));
  return hold ? new Promise((resolve) => held.push(() => resolve(answer()))) : answer();
});

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

const render = () =>
  renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GoalsScreen />
    </SafeAreaProvider>,
  );
type Tree = ReturnType<typeof render>;

const line = (tree: Tree) => findAll(tree, (p) => typeof p.points === 'string' && p.vectorEffect === 'non-scaling-stroke')[0];
/** The card's loading placeholder: the only Skeleton with the plot's height. */
const skeleton = (tree: Tree) => findAll(tree, (p) => p.height === 120 && p.rounded !== undefined)[0];
const retries = (tree: Tree) => findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function');
/** Reads the weights again, as a saved weigh-in does. */
const readAgain = (tree: Tree) => act(() => (findAll(tree, (p) => typeof p.onSaved === 'function')[0].props.onSaved as () => void)());
const xy = (tree: Tree) => (line(tree).props.points as string).split(' ').map((pair) => pair.split(',').map(Number));

beforeEach(() => {
  weights = [];
  listStatus = 200;
  lists = 0;
  held = [];
  hold = false;
  (globalThis as unknown as { fetch: unknown }).fetch = mockFetch;
  useSettingsStore.getState().reset();
  useUserStore.getState().resetProfile();
  useOnboardingStore.getState().reset();
});

afterEach(async () => {
  held.splice(0).forEach((answer) => answer());
  await settle();
});

test('loading: the section title shows with no message and no chart while the read is open', async () => {
  hold = true;
  const tree = render();
  await settle();

  const text = allText(tree);
  expect(text).toContain(en.goals.progress.title);
  expect(text).not.toContain(en.goals.progress.emptyNone);
  expect(text).not.toContain(en.goals.progress.loadFailed);
  expect(line(tree)).toBeUndefined();
});

test('error: the failure shows with a 44 pt Retry, and Retry reads again', async () => {
  // A 4xx is answered once; the API client retries a GET that fails with a 5xx.
  listStatus = 400;
  const tree = render();
  await settle();

  expect(allText(tree)).toContain(en.goals.progress.loadFailed);
  expect(allText(tree)).not.toContain(en.goals.progress.emptyNone);
  const retry = findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function')[0];
  const slop = retry.props.hitSlop as { top: number; bottom: number };
  expect(slop.top + slop.bottom + 18).toBeGreaterThanOrEqual(44);

  listStatus = 200;
  weights = [row('2026-12-01', 83), row('2026-12-08', 82)];
  const before = lists;
  await act(async () => {
    (retry.props.onPress as () => void)();
  });
  await settle();

  expect(lists).toBe(before + 1);
  expect(allText(tree)).not.toContain(en.goals.progress.loadFailed);
  expect(line(tree)).toBeDefined();
});

test('first read with nothing held: the skeleton, with no chart and no failure', async () => {
  hold = true;
  const tree = render();
  await settle();

  expect(skeleton(tree)).toBeDefined();
  expect(line(tree)).toBeUndefined();
  expect(retries(tree)).toHaveLength(0);
});

test('failed first read: the failure with Retry, no chart and no skeleton', async () => {
  // A 4xx is answered once; the API client retries a GET that fails with a 5xx.
  listStatus = 400;
  const tree = render();
  await settle();

  expect(allText(tree)).toContain(en.goals.progress.loadFailed);
  expect(retries(tree).length).toBeGreaterThan(0);
  expect(line(tree)).toBeUndefined();
  expect(skeleton(tree)).toBeUndefined();
});

test('failed read again with weights held: the chart stays, with the failure and Retry beside it', async () => {
  weights = [row('2026-12-01', 83), row('2026-12-08', 82)];
  const tree = render();
  await settle();
  const drawn = line(tree).props.points;

  hold = true;
  readAgain(tree);
  await settle();
  expect(held).toHaveLength(1);
  expect(line(tree).props.points).toBe(drawn);
  expect(skeleton(tree)).toBeUndefined();

  // A 4xx is answered once; the API client retries a GET that fails with a 5xx.
  listStatus = 400;
  hold = false;
  held.splice(0).forEach((answer) => answer());
  await settle();
  expect(line(tree).props.points).toBe(drawn);
  expect(allText(tree)).toContain('82 kg');
  expect(allText(tree).split(en.goals.progress.loadFailed)).toHaveLength(2);
  expect(skeleton(tree)).toBeUndefined();

  listStatus = 200;
  weights = [row('2026-12-01', 83), row('2026-12-08', 82), row('2026-12-09', 81)];
  const before = lists;
  await act(async () => {
    (retries(tree)[0].props.onPress as () => void)();
  });
  await settle();
  expect(lists).toBe(before + 1);
  expect(allText(tree)).not.toContain(en.goals.progress.loadFailed);
  expect(line(tree).props.points).not.toBe(drawn);
});

test('failed read again with no weigh-ins held: the empty line stays, with the failure beside it', async () => {
  const tree = render();
  await settle();

  listStatus = 400;
  readAgain(tree);
  await settle();
  expect(allText(tree)).toContain(en.goals.progress.emptyNone);
  expect(allText(tree).split(en.goals.progress.loadFailed)).toHaveLength(2);
});

test('one source: the card and Log weight share a single weight read on mount', async () => {
  weights = [row('2026-12-01', 83), row('2026-12-08', 82)];
  const tree = render();
  await settle();

  expect(lists).toBe(1);
  expect(line(tree)).toBeDefined();
});

test('empty: no weigh-ins asks for two days', async () => {
  const tree = render();
  await settle();

  expect(allText(tree)).toContain(en.goals.progress.emptyNone);
  expect(line(tree)).toBeUndefined();
});

test('empty: two entries on one day are one point, and ask for another weigh-in', async () => {
  weights = [row('2026-12-08', 82), { ...row('2026-12-08', 81.9), id: 'later', created_at: '2026-12-08T08:00:00Z' }];
  const tree = render();
  await settle();

  expect(allText(tree)).toContain(en.goals.progress.emptyOne);
  expect(line(tree)).toBeUndefined();
});

test('data: one point a day, spaced by date, heavier lower on the plot, with the latest weight and both dates', async () => {
  weights = [row('2026-12-08', 82), row('2026-11-28', 84), row('2026-12-03', 83)];
  const tree = render();
  await settle();

  const points = xy(tree);
  expect(points.map(([x]) => x)).toEqual([0, 50, 100]);
  const ys = points.map(([, y]) => y);
  expect(ys[0]).toBeLessThan(ys[1]);
  expect(ys[1]).toBeLessThan(ys[2]);
  const text = allText(tree);
  expect(text).toContain('82 kg');
  expect(text).toContain('28 Nov');
  expect(text).toContain('8 Dec');
  expect(findAll(tree, (p) => p.accessibilityLabel === 'Weight from 28 Nov to 8 Dec: 84 kg to 82 kg')).not.toHaveLength(0);
});

test('data: weights show in pounds when that is the preference', async () => {
  useSettingsStore.getState().setUnit('weight', 'lb');
  weights = [row('2026-12-01', 70), row('2026-12-08', 154.3, 'lb')];
  const tree = render();
  await settle();

  expect(allText(tree)).toContain('154.3 lb');
  expect(new Set(xy(tree).map(([, y]) => y)).size).toBe(1);
});
