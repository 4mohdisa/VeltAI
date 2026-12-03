// Row 31: the Goals fibre box (src/app/profile/goals.tsx) with empty, junk, decimal comma,
// exponent, negative and overflowing input. None of them is saved (not even as 0), and the
// screen never shows NaN, Infinity or 1e+ text. Fibre is whole grams with no maximum; a plain
// whole number is saved. Real screen and settings store; the goals read is mocked.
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
// Fibre is not 30, so "3e1" read as 30 would show as a change.
const TARGETS = { calories: 2100, protein: 150, carbs: 210, fat: 70, fibre: 25 };
const FIBRE = en.goals.fibre;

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
  const fibre = () =>
    findAll(tree, (p) => p.label === FIBRE && typeof p.onChangeText === 'function')[0].props as {
      value: string;
      onChangeText: (text: string) => void;
      onEndEditing: (e: { nativeEvent: { text: string } }) => void;
    };
  await settleAfter(() => fibre().onChangeText(typed));
  await settleAfter(() => fibre().onEndEditing({ nativeEvent: { text: typed } }));
  return { tree, fibre };
}

beforeEach(async () => {
  (api.goals.get as jest.Mock).mockResolvedValue(null);
  await setQueueAccount('user-a');
  useSettingsStore.getState().reset();
  useSettingsStore.getState().setCustomGoals(TARGETS);
  useSettingsStore.getState().setGoalMode('custom');
});

afterEach(async () => {
  unmountAll();
  await setQueueAccount(null);
});

test.each([
  ['an exponent', '3e1'],
  ['a negative value', '-5'],
  ['letters', 'abc'],
  ['the word Infinity', 'Infinity'],
  ['empty', ''],
  ['a space', ' '],
  ['a decimal comma', '1,5'],
  ['a 30 digit value', '9'.repeat(30)],
])('%s is not saved and never shows NaN, Infinity or 1e+', async (_, typed) => {
  const { tree, fibre } = await enter(typed);
  expect(useSettingsStore.getState().customGoals.fibre).toBe(TARGETS.fibre);
  expect(fibre().value).toBe(String(TARGETS.fibre));
  // The box may echo what was typed ("Infinity"); everything else must not.
  expect(allText(tree).replace(`"value":${JSON.stringify(typed)}`, '')).not.toMatch(/NaN|Infinity|∞|e\+/);
});

test('a plain whole number of fibre grams is saved and shown', async () => {
  const { fibre } = await enter('35');
  expect(useSettingsStore.getState().customGoals.fibre).toBe(35);
  expect(fibre().value).toBe('35');
});
