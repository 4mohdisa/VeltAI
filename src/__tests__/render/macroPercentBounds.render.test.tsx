// Row 31: the Goals macro percent box (src/app/profile/goals.tsx) with empty, junk, decimal,
// decimal comma, exponent, negative and overflowing input. None of them is saved, and the
// screen never shows NaN, Infinity or 1e+ text. A plain whole percent is still clamped to
// 0..100 and turned into grams. Real screen and settings store; the goals read is mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GoalsScreen from '@/app/profile/goals';
import { api } from '@/lib/api';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { useSettingsStore } from '@/lib/settings/store';
import { act, allText, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return { ...actual, api: { ...actual.api, goals: { get: jest.fn() } } };
});

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const TARGETS = { calories: 2100, protein: 150, carbs: 210, fat: 70, fibre: 30 };
const PROTEIN_PCT = `${en.goals.protein}, %`;
// 150 g of protein at 4 kcal per gram is 29% of 2100 kcal.
const STORED_PCT = '29';

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

async function enter(typed: string) {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GoalsScreen />
    </SafeAreaProvider>,
  );
  await settleAfter(() => undefined);
  const percent = () =>
    findAll(tree, (p) => p.accessibilityLabel === PROTEIN_PCT && typeof p.onChangeText === 'function')[0].props as {
      value: string;
      onChangeText: (text: string) => void;
      onEndEditing: (e: { nativeEvent: { text: string } }) => void;
    };
  await settleAfter(() => percent().onChangeText(typed));
  await settleAfter(() => percent().onEndEditing({ nativeEvent: { text: typed } }));
  return { tree, percent };
}

beforeEach(async () => {
  (api.goals.get as jest.Mock).mockResolvedValue(null);
  await setQueueAccount('user-a');
  useSettingsStore.getState().reset();
  useSettingsStore.getState().setCustomGoals(TARGETS);
  useSettingsStore.getState().setGoalMode('custom');
  useSettingsStore.getState().setMacroSplitBy('percent');
});

afterEach(async () => {
  unmountAll();
  await setQueueAccount(null);
});

test.each([
  ['an exponent', '3e1'],
  ['a negative value', '-5'],
  ['a decimal', '25.7'],
  ['a decimal comma', '1,5'],
  ['the word Infinity', 'Infinity'],
  ['empty', ''],
  ['a space', ' '],
  ['letters', 'abc'],
  ['trailing letters', '2000abc'],
  ['a 30 digit value', '9'.repeat(30)],
  ['the first whole number past the exact range (2^53)', String(Number.MAX_SAFE_INTEGER + 1)],
])('%s is not saved and never shows NaN, Infinity or 1e+', async (_, typed) => {
  const { tree, percent } = await enter(typed);
  expect(useSettingsStore.getState().customGoals.protein).toBe(TARGETS.protein);
  expect(percent().value).toBe(STORED_PCT);
  // The box may echo what was typed ("Infinity"); everything else must not.
  expect(allText(tree).replace(`"value":${JSON.stringify(typed)}`, '')).not.toMatch(/NaN|Infinity|∞|e\+/);
});

test('a plain whole percent is saved as grams and shown', async () => {
  const { percent } = await enter('30');
  // 30% of 2100 kcal at 4 kcal per gram.
  expect(useSettingsStore.getState().customGoals.protein).toBe(158);
  expect(percent().value).toBe('30');
});
