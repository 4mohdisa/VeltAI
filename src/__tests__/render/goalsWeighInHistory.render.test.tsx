// Row 39: the weigh-in history under Your progress on the Goals screen
// (src/components/domain/WeighInHistory.tsx). Loading, error with Retry, empty, and
// data with and without a note. Same harness as goalsProgress.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GoalsScreen from '@/app/profile/goals';
import { useUserStore } from '@/lib/data/userStore';
import en from '@/lib/i18n/locales/en.json';
import { useSettingsStore } from '@/lib/settings/store';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, allText, findAll, renderScreen } from './helpers';

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const json = (data: unknown, status = 200) =>
  Promise.resolve({ ok: status < 300, status, json: async () => ({ data, error: status < 300 ? null : 'error' }) });

const row = (date: string, weight: number, notes: string | null = null, unit = 'kg') => ({
  id: date, user_id: 'u1', date, weight, unit, notes, created_at: `${date}T00:00:00Z`,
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

const HISTORY = en.goals.weighIns;
const retries = (tree: Tree) =>
  findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function');
/** The screen's text from the history title on, so the card above is left out. */
const history = (tree: Tree) => {
  const text = allText(tree);
  return text.slice(text.indexOf(HISTORY.title));
};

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

test('loading: the title shows with no rows and no empty line while nothing is held', async () => {
  hold = true;
  const tree = render();
  await settle();

  expect(allText(tree)).toContain(HISTORY.title);
  expect(allText(tree)).not.toContain(HISTORY.empty);
  expect(retries(tree)).toHaveLength(0);
});

test('error: the failure shows with Retry, and Retry reads again and shows the rows', async () => {
  // A 4xx is answered once; the API client retries a GET that fails with a 5xx.
  listStatus = 400;
  const tree = render();
  await settle();

  expect(history(tree)).toContain(en.goals.progress.loadFailed);
  expect(history(tree)).not.toContain(HISTORY.empty);

  listStatus = 200;
  weights = [row('2026-12-08', 82)];
  const before = lists;
  const retry = retries(tree);
  await act(async () => {
    (retry[retry.length - 1].props.onPress as () => void)();
  });
  await settle();

  expect(lists).toBe(before + 1);
  expect(history(tree)).not.toContain(en.goals.progress.loadFailed);
  expect(history(tree)).toContain('82 kg');
});

test('empty: no weigh-ins says so, with no row and no Retry', async () => {
  const tree = render();
  await settle();

  expect(history(tree)).toContain(HISTORY.empty);
  expect(retries(tree)).toHaveLength(0);
});

test('data: newest first, each with its date and weight, and a note only where one was saved', async () => {
  weights = [row('2026-12-01', 83.4, 'after a run'), row('2026-12-08', 82), row('2026-11-20', 85, '')];
  const tree = render();
  await settle();

  const text = history(tree);
  expect(text).not.toContain(HISTORY.empty);
  const at = ['8 Dec', '82 kg', '1 Dec', '83.4 kg', 'after a run', '20 Nov', '85 kg'].map((shown) => text.indexOf(`"${shown}"`));
  expect(at.every((i) => i >= 0)).toBe(true);
  expect(at).toEqual([...at].sort((a, b) => a - b));
  const notes = findAll(tree, (p) => p.children === 'after a run');
  expect(notes.length).toBeGreaterThan(0);
  expect(text.split('"after a run"')).toHaveLength(2);
});

test('data: weights show in pounds when that is the preference', async () => {
  useSettingsStore.getState().setUnit('weight', 'lb');
  weights = [row('2026-12-08', 80)];
  const tree = render();
  await settle();

  expect(history(tree)).toContain('176.4 lb');
  expect(history(tree)).not.toContain('80 kg');
});

test('held rows stay on screen while they are read again', async () => {
  weights = [row('2026-12-08', 82)];
  const tree = render();
  await settle();
  expect(history(tree)).toContain('82 kg');

  hold = true;
  const refetch = findAll(tree, (p) => typeof p.onSaved === 'function')[0].props.onSaved as () => void;
  act(() => refetch());
  await settle();

  expect(held).toHaveLength(1);
  expect(history(tree)).toContain('82 kg');
});

test('a failed read again keeps the held rows on screen, with the failure and one Retry above them', async () => {
  weights = [row('2026-12-08', 82), row('2026-12-01', 83.4, 'after a run')];
  const tree = render();
  await settle();

  // A 4xx is answered once; the API client retries a GET that fails with a 5xx.
  listStatus = 400;
  const refetch = findAll(tree, (p) => typeof p.onSaved === 'function')[0].props.onSaved as () => void;
  act(() => refetch());
  await settle();

  // One notice, on the card above: the history keeps its rows and adds no second Retry.
  expect(allText(tree).split(en.goals.progress.loadFailed)).toHaveLength(2);
  const text = history(tree);
  expect(text).not.toContain(en.goals.progress.loadFailed);
  expect(text).toContain('82 kg');
  expect(text).toContain('83.4 kg');
  expect(text).toContain('after a run');
  expect(text).not.toContain(HISTORY.empty);

  listStatus = 200;
  weights = [row('2026-12-09', 81.5), row('2026-12-08', 82)];
  await act(async () => {
    (retries(tree)[0].props.onPress as () => void)();
  });
  await settle();

  expect(allText(tree)).not.toContain(en.goals.progress.loadFailed);
  expect(history(tree)).toContain('81.5 kg');
  expect(history(tree)).not.toContain('83.4 kg');
});
