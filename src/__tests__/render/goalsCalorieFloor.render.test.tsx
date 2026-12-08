// Row 31: the Goals calorie figure (src/app/profile/goals.tsx) below the calorie floor. It
// used to be raised to the floor and saved; now it is refused with the range message, the
// typed text stays and nothing is saved, as on the onboarding Adjust sheet. The range is in
// the unit being typed, kcal or kJ, and a kJ figure is checked before it is rounded to kcal.
// The floor itself and values above it save. Real screen, settings and user stores; the goals read is mocked.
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

// 1,500 kcal is 6,276 kJ; 1,200 kcal is 5,020.8 kJ, shown as 5,021. A saved kJ figure is
// stored as its unrounded kcal.
test.each([
  ['male', '6275', false],
  ['male', '6276', true],
  ['male', '6277', true],
  ['female', '5020', false],
  ['female', '5021', true],
  ['female', '5022', true],
] as const)('in kJ at the %s floor, %s is saved: %s', async (sex, typed, saved) => {
  useUserStore.getState().setProfile({ sex });
  useSettingsStore.getState().setUnit('energy', 'kJ');
  const { tree } = await enter(typed, `${en.goals.dailyCalories}, kJ`);
  const range = `Enter a target between ${sex === 'male' ? '6,276' : '5,021'} and 41,840 kJ`;
  const stored = useSettingsStore.getState().customGoals.calories;
  if (saved) expect(stored).toBeCloseTo(Number(typed) / 4.184, 6);
  else expect(stored).toBe(TARGETS.calories);
  expect(allText(tree).includes(range)).toBe(!saved);
});

test('a kJ target reads back as typed, also after the screen is opened again', async () => {
  useSettingsStore.getState().setUnit('energy', 'kJ');
  const label = `${en.goals.dailyCalories}, kJ`;
  const { calories } = await enter('6277', label);
  expect(calories().value).toBe('6277');
  unmountAll();
  const reopened = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GoalsScreen />
    </SafeAreaProvider>,
  );
  await settleAfter(() => undefined);
  const field = findAll(reopened, (p) => p.accessibilityLabel === label && typeof p.onChangeText === 'function')[0];
  expect(field.props.value).toBe('6277');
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

// A custom target under the new floor after a change of sex is raised by the settings store,
// with protein, carbs and fat split from the new target, and the screen says so. A change that
// leaves the target above the floor says nothing and keeps the user's grams.
const HINT = en.goals.reconcileHint.split('{{')[0];
const macroKcal = ({ protein, carbs, fat }: typeof TARGETS) => protein * 4 + carbs * 4 + fat * 9;

test.each([
  ['raised to the new floor', 1300, 1500, true],
  ['left alone above it', 2000, 2000, false],
] as const)('a change of sex with a custom target that is %s', async (_, before, after, raised) => {
  useUserStore.getState().setProfile({ sex: 'female', weightKg: 82, heightCm: 178, age: 28 });
  const mine = { calories: before, protein: 100, carbs: 120, fat: 40, fibre: 30 };
  useSettingsStore.getState().setCustomGoals(mine);
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GoalsScreen />
    </SafeAreaProvider>,
  );
  await settleAfter(() => useUserStore.getState().setProfile({ sex: 'male' }));
  const goals = useSettingsStore.getState().customGoals;
  expect(goals.calories).toBe(after);
  expect(allText(tree).includes(en.goals.calorieRaised)).toBe(raised);
  if (raised) {
    expect(Math.abs(macroKcal(goals) - after)).toBeLessThanOrEqual(10);
    expect(goals.fibre).toBe(mine.fibre);
    expect(allText(tree)).not.toContain(HINT);
  } else {
    expect(goals).toEqual({ ...mine, calories: after });
  }
});

test('with no measurements to split from, a raised target keeps the user\'s grams', async () => {
  useUserStore.getState().setProfile({ sex: 'female', weightKg: 0, heightCm: 0, age: 0 });
  const mine = { calories: 1300, protein: 100, carbs: 120, fat: 40, fibre: 30 };
  useSettingsStore.getState().setCustomGoals(mine);
  useUserStore.getState().setProfile({ sex: 'male' });
  expect(useSettingsStore.getState().customGoals).toEqual({ ...mine, calories: 1500 });
});
