// Row 31: the Goals macro grams box (src/app/profile/goals.tsx) with empty, junk, decimal,
// exponent, negative, Unicode digit and overflowing input. None of them is saved, and the
// screen never shows NaN, Infinity or 1e+ text. The grams box has no maximum of its own, so
// "just above the maximum" is the first whole number a JS number cannot hold exactly (2^53).
// Real screen and settings store; the goals read is mocked.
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
const PROTEIN_G = `${en.goals.protein}, g`;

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
  const grams = () =>
    findAll(tree, (p) => p.accessibilityLabel === PROTEIN_G && typeof p.onChangeText === 'function')[0].props as {
      value: string;
      onChangeText: (text: string) => void;
      onEndEditing: (e: { nativeEvent: { text: string } }) => void;
    };
  await settleAfter(() => grams().onChangeText(typed));
  await settleAfter(() => grams().onEndEditing({ nativeEvent: { text: typed } }));
  return { tree, grams };
}

beforeEach(async () => {
  (api.goals.get as jest.Mock).mockResolvedValue(null);
  await setQueueAccount('user-a');
  useSettingsStore.getState().reset();
  useSettingsStore.getState().setCustomGoals(TARGETS);
  useSettingsStore.getState().setGoalMode('custom');
  useSettingsStore.getState().setMacroSplitBy('grams');
});

afterEach(async () => {
  unmountAll();
  await setQueueAccount(null);
});

test.each([
  ['empty', ''],
  ['spaces only', '   '],
  ['letters', 'abc'],
  ['trailing letters', '2000abc'],
  ['a decimal', '25.7'],
  ['an exponent', '3e1'],
  ['the word Infinity', 'Infinity'],
  ['a negative value', '-40'],
  ['Arabic-Indic digits', '١٢'],
  ['Devanagari digits', '२५'],
  ['a 30 digit value', '9'.repeat(30)],
  ['a 400 digit value', '9'.repeat(400)],
  ['a value just above the largest exact whole number', String(Number.MAX_SAFE_INTEGER + 1)],
])('%s is not saved and never shows NaN, Infinity or 1e+', async (_, typed) => {
  const { tree, grams } = await enter(typed);
  expect(useSettingsStore.getState().customGoals.protein).toBe(TARGETS.protein);
  expect(grams().value).toBe(String(TARGETS.protein));
  // The box may echo what was typed ("Infinity"); everything else must not.
  expect(allText(tree).replace(`"value":${JSON.stringify(typed)}`, '')).not.toMatch(/NaN|Infinity|∞|e\+/);
});

test('a plain whole number of grams is saved and shown', async () => {
  const { grams } = await enter(' 180 ');
  expect(useSettingsStore.getState().customGoals.protein).toBe(180);
  expect(grams().value).toBe('180');
});
