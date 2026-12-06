// Onboarding "Targets" step with no body measurements (Row 31 soak, screen pack 2.9).
// Protein is weight x g/kg, so a missing weight showed "0g protein" as if it were a
// computed target. Without height and weight there is no target to show: the screen
// asks for the missing measurement instead, with the setup validation wording.
import TargetsScreen from '@/app/onboarding/targets';
import en from '@/lib/i18n/locales/en.json';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { act, allText, buttonWithTitle, findAll, renderScreen } from './helpers';

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const render = () =>
  renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <TargetsScreen />
    </SafeAreaProvider>,
  );

const tg = en.onboarding.targets;
const macroBadge = (template: string) => new RegExp(`^${template.replace('{{grams}}', '\\d+')}$`);
const kcalHero = new RegExp(en.labelScan.totalKcal.replace('{{kcal}}', '[\\d,]+'));

beforeEach(() => {
  useOnboardingStore.getState().reset();
  useOnboardingStore.setState({ age: 30, sex: 'male', activity_level: 'moderate', goal: 'muscle' });
});

test.each([
  ['height and weight are both missing', {}, en.onboarding.validation.heightMissing],
  ['only the weight is missing', { height_cm: 175 }, en.onboarding.validation.weightMissing],
  ['only the height is missing', { weight_kg: 75 }, en.onboarding.validation.heightMissing],
])('when %s, no computed protein or other macro is shown, only the measurement prompt', (_, body, prompt) => {
  useOnboardingStore.setState(body);
  const tree = render();
  const text = allText(tree);

  for (const template of [tg.protein, tg.carbs, tg.fat]) {
    expect(findAll(tree, (p) => typeof p.label === 'string' && macroBadge(template).test(p.label))).toHaveLength(0);
  }
  expect(text).not.toMatch(kcalHero);
  expect(text).toContain(prompt);
  expect(buttonWithTitle(tree, tg.accept)).toBeUndefined();
  expect(buttonWithTitle(tree, tg.adjust)).toBeUndefined();
});

test('the prompt sends the user back to the measurements step', () => {
  const tree = render();
  act(() => (buttonWithTitle(tree, en.common.goBack)!.props.onPress as () => void)());

  expect(router.push).toHaveBeenCalledWith('/onboarding/measurements');
});

test('with both measurements the computed protein still shows', () => {
  useOnboardingStore.setState({ height_cm: 175, weight_kg: 75 });
  const tree = render();

  expect(findAll(tree, (p) => p.label === tg.protein.replace('{{grams}}', '150'))[0]).toBeDefined();
  expect(allText(tree)).not.toContain(en.onboarding.validation.weightMissing);
});
