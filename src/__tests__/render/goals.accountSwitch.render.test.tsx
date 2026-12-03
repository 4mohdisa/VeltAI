// PHASE4_ROWS.md row 31: what is typed on Goals (src/app/profile/goals.tsx) and not yet saved is
// the typist's only. Real screen, settings store and queue; the goals read is mocked.
// Also typed text: empty, non-numeric or decimal text (a decimal comma too) saves nothing.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GoalsScreen from '@/app/profile/goals';
import { api } from '@/lib/api';
import en from '@/lib/i18n/locales/en.json';
import { closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import { useSettingsStore } from '@/lib/settings/store';
import { setItem } from '@/lib/storage/secureStore';
import { act, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return { ...actual, api: { ...actual.api, goals: { get: jest.fn() } } };
});

jest.mock('@/lib/storage/secureStore', () => ({
  ...jest.requireActual('@/lib/storage/secureStore'),
  setItem: jest.fn().mockResolvedValue(true),
}));

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const TYPED = '1987';
const TARGETS = { calories: 2100, protein: 150, carbs: 210, fat: 70, fibre: 30 };
const { dailyCalories, protein, carbs, fat, fibre } = en.goals;
const FIELDS: [string, 'grams' | 'percent'][] = [
  [dailyCalories, 'grams'],
  [`${protein}, g`, 'grams'],
  [`${carbs}, g`, 'grams'],
  [`${fat}, g`, 'grams'],
  [`${protein}, %`, 'percent'],
  [`${carbs}, %`, 'percent'],
  [`${fat}, %`, 'percent'],
  [fibre, 'grams'],
];
const LEAVING: [string, () => Promise<void>][] = [
  ['a switch to B', () => setQueueAccount('user-b')],
  ['a sign-out', closeQueueSession],
];

type Tree = ReturnType<typeof renderScreen>;

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GoalsScreen />
    </SafeAreaProvider>,
  );
  await settleAfter(() => undefined);
  return tree;
}

const field = (tree: Tree, label: string) =>
  findAll(
    tree,
    (p) =>
      typeof p.onChangeText === 'function' &&
      (p.accessibilityLabel === label || p.label === label || String(p.accessibilityLabel).startsWith(`${label}, ${en.goals.caloriesSpoken}`)),
  )[0].props as {
    value: string;
    onChangeText: (text: string) => void;
    onEndEditing: (e: { nativeEvent: { text: string } }) => void;
  };

const isShown = (tree: Tree, text: string) => findAll(tree, (p) => p.value === text).length > 0;

const setOwnTargets = () => {
  useSettingsStore.getState().setCustomGoals(TARGETS);
  useSettingsStore.getState().setGoalMode('custom');
};

beforeEach(async () => {
  (api.goals.get as jest.Mock).mockResolvedValue(null);
  await setQueueAccount('user-a');
  useSettingsStore.getState().reset();
  setOwnTargets();
});

afterEach(async () => {
  unmountAll();
  await setQueueAccount(null);
});

describe.each(FIELDS)('%s', (label, splitBy) => {
  beforeEach(() => useSettingsStore.getState().setMacroSplitBy(splitBy));

  test.each(LEAVING)('typed and not saved, then %s: the text goes and is saved for no one', async (_label, leave) => {
    const tree = await render();
    const typist = field(tree, label);
    const before = typist.value;
    await settleAfter(() => typist.onChangeText(TYPED));
    expect(field(tree, label).value).toBe(TYPED);

    await settleAfter(leave);
    await settleAfter(setOwnTargets);
    expect(field(tree, label).value).toBe(before);
    expect(isShown(tree, TYPED)).toBe(false);

    await settleAfter(() => typist.onEndEditing({ nativeEvent: { text: TYPED } }));
    expect(useSettingsStore.getState().customGoals).toEqual(TARGETS);
    expect(isShown(tree, TYPED)).toBe(false);
  });
});

test('text whose editing ends while the queue still stores the switch to B is saved for no one', async () => {
  const tree = await render();
  await settleAfter(() => field(tree, fibre).onChangeText(TYPED));
  let store: (isSaved: boolean) => void = () => undefined;
  jest.mocked(setItem).mockReturnValueOnce(new Promise((resolve) => (store = resolve)));
  let switching: Promise<void> | undefined;
  await settleAfter(() => {
    switching = setQueueAccount('user-b');
  });
  await settleAfter(() => field(tree, fibre).onEndEditing({ nativeEvent: { text: TYPED } }));
  expect(useSettingsStore.getState().customGoals.fibre).toBe(TARGETS.fibre);

  await settleAfter(() => {
    store(true);
    return switching;
  });
  expect(isShown(tree, TYPED)).toBe(false);
});

test('in the same account typed text stays until editing ends, and is saved then', async () => {
  const tree = await render();
  await settleAfter(() => field(tree, fibre).onChangeText('41'));
  await settleAfter(() => setQueueAccount('user-a'));
  expect(field(tree, fibre).value).toBe('41');

  await settleAfter(() => field(tree, fibre).onEndEditing({ nativeEvent: { text: '41' } }));
  expect(useSettingsStore.getState().customGoals.fibre).toBe(41);
  expect(field(tree, fibre).value).toBe('41');
});

test.each([
  ['an emptied field', ' ', TARGETS.fibre],
  ['text that is no number', 'abc', TARGETS.fibre],
  ['a decimal comma', '12,6', TARGETS.fibre],
])('%s commits only a number, and the field shows what is stored', async (_label, typed, stored) => {
  const tree = await render();
  await settleAfter(() => field(tree, fibre).onChangeText(typed));
  await settleAfter(() => field(tree, fibre).onEndEditing({ nativeEvent: { text: typed } }));
  expect(useSettingsStore.getState().customGoals.fibre).toBe(stored);
  expect(field(tree, fibre).value).toBe(String(stored));
});
