// Row 39: the Your progress figure on the Goals screen (src/app/profile/goals.tsx):
// the change from the first weigh-in to the latest, signed, in the user's unit.
// Data, empty, loading and error. Dates count back from today.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GoalsScreen from '@/app/profile/goals';
import { dayMonth } from '@/lib/data/energyRange';
import { useUserStore } from '@/lib/data/userStore';
import { addDays, fromIso, isoDate } from '@/lib/date/localDate';
import en from '@/lib/i18n/locales/en.json';
import { useSettingsStore } from '@/lib/settings/store';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, findAll, renderScreen } from './helpers';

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

const day = (ago: number) => addDays(isoDate(), -ago);
const logged = (ago: number, weight: number, unit = 'kg') => ({
  id: `w${ago}`, user_id: 'u1', date: day(ago), weight, unit, notes: null, created_at: fromIso(day(ago)).toISOString(),
});

let weights: unknown;
let listStatus: number;
// A held read stays open until answered, so the loading state can be read.
let held: (() => void)[];
let hold: boolean;
const mockFetch = jest.fn((url: string) => {
  if (!url.includes('/api/body-weight')) return json({});
  const answer = () => (listStatus < 300 ? json(weights) : json(null, listStatus));
  return hold ? new Promise((resolve) => held.push(() => resolve(answer()))) : answer();
});

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

const render = async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GoalsScreen />
    </SafeAreaProvider>,
  );
  await settle();
  return tree;
};
type Tree = Awaited<ReturnType<typeof render>>;

/** The figure as drawn: its number, unit and the line under it, or undefined when there is none. */
const figure = (tree: Tree) => {
  const [stat] = findAll(tree, (p) => typeof p.value === 'string' && typeof p.unit === 'string' && typeof p.sub === 'string');
  return stat && { value: stat.props.value, unit: stat.props.unit, sub: stat.props.sub };
};
const says = (tree: Tree, text: string) => findAll(tree, (p) => p.children === text).length > 0;
const since = (ago: number) => `Change since ${dayMonth(day(ago))}`;

beforeEach(() => {
  weights = [];
  listStatus = 200;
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

test('data: weight lost shows with a minus sign, the unit and the first day', async () => {
  weights = [logged(0, 82), logged(12, 84.3), logged(5, 90)];
  const tree = await render();

  expect(figure(tree)).toEqual({ value: '−2.3', unit: 'kg', sub: since(12) });
  expect(says(tree, '−2.3')).toBe(true);
});

test('data: weight gained shows with a plus sign', async () => {
  weights = [logged(7, 82), logged(0, 83)];
  expect(figure(await render())).toEqual({ value: '+1', unit: 'kg', sub: since(7) });
});

test('data: no movement shows 0 with no sign', async () => {
  weights = [logged(7, 82), logged(0, 82)];
  expect(figure(await render())).toEqual({ value: '0', unit: 'kg', sub: since(7) });
});

test('data: the figure is in pounds when that is the preference', async () => {
  useSettingsStore.getState().setUnit('weight', 'lb');
  weights = [logged(7, 84), logged(0, 82)];
  expect(figure(await render())).toEqual({ value: '−4.4', unit: 'lb', sub: since(7) });
});

test('empty: no weigh-ins show the wording, not a number', async () => {
  const tree = await render();

  expect(figure(tree)).toBeUndefined();
  expect(says(tree, en.goals.progress.emptyNone)).toBe(true);
});

test('empty: one day of weigh-ins shows the wording, not a number', async () => {
  weights = [logged(0, 82), { ...logged(0, 81), id: 'again' }];
  const tree = await render();

  expect(figure(tree)).toBeUndefined();
  expect(says(tree, en.goals.progress.emptyOne)).toBe(true);
});

test('loading: no figure and no wording while the read is open', async () => {
  hold = true;
  weights = [logged(7, 84), logged(0, 82)];
  const tree = await render();

  expect(figure(tree)).toBeUndefined();
  expect(says(tree, en.goals.progress.title)).toBe(true);
  expect(says(tree, en.goals.progress.emptyNone)).toBe(false);
});

test('error: the failure and its Retry show, not a figure', async () => {
  // A 4xx is answered once; the API client retries a GET that fails with a 5xx.
  listStatus = 400;
  const tree = await render();

  expect(figure(tree)).toBeUndefined();
  expect(says(tree, en.goals.progress.loadFailed)).toBe(true);
  expect(findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function')).not.toHaveLength(0);
});
