// Row 31: the onboarding Targets Adjust sheet (src/app/onboarding/targets.tsx) with junk,
// decimal, exponent, negative and empty calorie text. None of them is saved, the box goes
// back to the shown target and the range is stated; a plain whole number in the band saves.
import TargetsScreen from '@/app/onboarding/targets';
import en from '@/lib/i18n/locales/en.json';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import { act, allText, buttonWithTitle, findAll, renderScreen } from './helpers';

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const tg = en.onboarding.targets;
// Unspecified sex takes the higher 1,500 kcal floor.
const rangeMessage = 'Enter a target between 1,500 and 10,000 kcal';

async function enter(typed: string) {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <TargetsScreen />
    </SafeAreaProvider>,
  );
  await act(async () => (buttonWithTitle(tree, tg.adjust)!.props.onPress as () => void)());
  const field = () => findAll(tree, (p) => p.label === tg.caloriesLabel && typeof p.onChangeText === 'function')[0];
  const shown = String(field().props.value);
  act(() => (field().props.onChangeText as (t: string) => void)(typed));
  act(() => (buttonWithTitle(tree, en.common.save)!.props.onPress as () => void)());
  return { tree, field, shown };
}

beforeEach(() => {
  useOnboardingStore.getState().reset();
  useOnboardingStore.setState({ age: 30, height_cm: 175, weight_kg: 75 });
});

test.each([
  ['trailing letters', '2000abc'],
  ['a decimal', '2000.9'],
  ['an exponent', '1e3'],
  ['a negative value', '-5'],
  ['empty', ''],
])('%s is not saved and the box goes back to the shown target', async (_, typed) => {
  const { tree, field, shown } = await enter(typed);
  expect(useOnboardingStore.getState().calorie_target).toBeNull();
  expect(field().props.value).toBe(shown);
  expect(allText(tree)).toContain(rangeMessage);
});

test('a plain whole number in the band is saved and shown', async () => {
  const { tree } = await enter('2000');
  expect(useOnboardingStore.getState().calorie_target).toBe(2000);
  expect(allText(tree)).toContain('2,000');
});
