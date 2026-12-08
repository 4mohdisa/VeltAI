// Row 31: the Goals calorie figure (src/app/profile/goals.tsx) below the calorie floor. It
// used to be raised to the floor and saved; now it is refused with the range message, the
// typed text stays and nothing is saved, as on the onboarding Adjust sheet. The range is in
// the unit being typed, kcal or kJ. The floor itself and values above it save. Real screen, settings and user stores; the goals read is mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GoalsScreen from '@/app/profile/goals';
import { api } from '@/lib/api';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { useUserStore } from '@/lib/data/userStore';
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
// A male profile takes the 1,500 kcal floor.
const RANGE = 'Enter a target between 1,500 and 10,000 kcal';
// The same band in kJ (x 4.184).
const RANGE_KJ = 'Enter a target between 6,276 and 41,840 kJ';

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

async function enter(typed: string, label = CALORIES) {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GoalsScreen />
    </SafeAreaProvider>,
  );
  await settleAfter(() => undefined);
  const calories = () =>
    findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onChangeText === 'function')[0].props as {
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
  useUserStore.getState().setProfile({ sex: 'male' });
  useSettingsStore.getState().setCustomGoals(TARGETS);
  useSettingsStore.getState().setGoalMode('custom');
});

afterEach(async () => {
  unmountAll();
  await setQueueAccount(null);
});

test('a value below the floor is refused with the range, keeps the typed text and saves nothing', async () => {
  const { tree, calories } = await enter('800');
  expect(useSettingsStore.getState().customGoals.calories).toBe(TARGETS.calories);
  expect(calories().value).toBe('800');
  expect(allText(tree)).toContain(RANGE);
});

test('in kJ the range is quoted in kJ, and a value below the floor saves nothing', async () => {
  useSettingsStore.getState().setUnit('energy', 'kJ');
  const { tree, calories } = await enter('5000', `${en.goals.dailyCalories}, kJ`);
  expect(useSettingsStore.getState().customGoals.calories).toBe(TARGETS.calories);
  expect(calories().value).toBe('5000');
  expect(allText(tree)).toContain(RANGE_KJ);
  expect(allText(tree)).not.toContain(RANGE);
});

test('typing again clears the range message', async () => {
  const { tree, calories } = await enter('800');
  await settleAfter(() => calories().onChangeText('80'));
  expect(allText(tree)).not.toContain(RANGE);
});

test.each([
  ['the floor', '1500', 1500],
  ['a value above the floor', '2000', 2000],
])('%s is saved and shown', async (_, typed, saved) => {
  const { tree, calories } = await enter(typed);
  expect(useSettingsStore.getState().customGoals.calories).toBe(saved);
  expect(calories().value).toBe(typed);
  expect(allText(tree)).not.toContain(RANGE);
});

test('text that is no whole number saves nothing and the box goes back to the stored value', async () => {
  const { calories } = await enter('2000abc');
  expect(useSettingsStore.getState().customGoals.calories).toBe(TARGETS.calories);
  expect(calories().value).toBe(String(TARGETS.calories));
});
