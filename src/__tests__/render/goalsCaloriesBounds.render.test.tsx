// Row 31: the Goals calorie figure (src/app/profile/goals.tsx) with empty, junk, decimal,
// decimal comma, exponent, negative and overflowing input. None of them is saved (not even
// as the calorie floor), and the screen never shows NaN, Infinity or 1e+ text. A plain whole
// number is saved. Real screen and settings store; the goals read is mocked.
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
const CALORIES = `${en.goals.dailyCalories}, ${en.goals.caloriesSpoken}`;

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
  const calories = () =>
    findAll(tree, (p) => p.accessibilityLabel === CALORIES && typeof p.onChangeText === 'function')[0].props as {
      value: string;
      onChangeText: (text: string) => void;
      onEndEditing: (e: { nativeEvent: { text: string } }) => void;
    };
  await settleAfter(() => calories().onChangeText(typed));
  await settleAfter(() => calories().onEndEditing({ nativeEvent: { text: typed } }));
  return { tree, calories };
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
  ['a negative value', '-500'],
  ['an exponent', '3e3'],
  ['trailing letters', '2000abc'],
  ['a decimal', '2000.9'],
  ['a decimal comma', '1,5'],
  ['the word Infinity', 'Infinity'],
  ['empty', ''],
  ['a space', ' '],
  ['letters', 'abc'],
  ['a 30 digit value', '9'.repeat(30)],
])('%s is not saved and never shows NaN, Infinity or 1e+', async (_, typed) => {
  const { tree, calories } = await enter(typed);
  expect(useSettingsStore.getState().customGoals.calories).toBe(TARGETS.calories);
  expect(calories().value).toBe(String(TARGETS.calories));
  // The box may echo what was typed ("Infinity"); everything else must not.
  expect(allText(tree).replace(`"value":${JSON.stringify(typed)}`, '')).not.toMatch(/NaN|Infinity|∞|e\+/);
});

test('a plain whole number of calories is saved and shown', async () => {
  const { calories } = await enter('2000');
  expect(useSettingsStore.getState().customGoals.calories).toBe(2000);
  expect(calories().value).toBe('2000');
});
