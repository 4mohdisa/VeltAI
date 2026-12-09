// PHASE4_ROWS.md row 42 (decided 2026-12-07): on onboarding measurements, Continue is
// disabled until age, height and current weight are all valid, and a line above it names
// each of the three still blank, so the disabled button is never silent. Before, Continue
// was always enabled and gave its reasons only after a press.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import MeasurementsScreen from '@/app/onboarding/measurements';
import TargetsScreen from '@/app/onboarding/targets';
import en from '@/lib/i18n/locales/en.json';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, allText, buttonWithTitle, findAll, renderScreen } from './helpers';

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const m = en.onboarding.measurements;
const FIELDS = { age: m.ageLabel, height: m.heightCmA11y, weight: m.weightKgA11y } as const;
const VALID = { age: '30', height: '180', weight: '70' } as const;
const NAMES = { age: m.ageLabel, height: m.heightLabel, weight: m.weightLabel } as const;
type Field = keyof typeof FIELDS;
type Tree = ReturnType<typeof renderScreen>;

const type = (tree: Tree, field: Field, text: string) =>
  act(() =>
    (findAll(tree, (p) => (p.label === FIELDS[field] || p.accessibilityLabel === FIELDS[field]) && typeof p.onChangeText === 'function')[0].props
      .onChangeText as (t: string) => void)(text),
  );
const fillAllBut = (tree: Tree, skip?: Field) => {
  for (const field of Object.keys(FIELDS) as Field[]) if (field !== skip) type(tree, field, VALID[field]);
};
const continueDisabled = (tree: Tree) => buttonWithTitle(tree, m.continue)!.props.disabled;
const hint = (names: string[]) => m.continueNeeds.replace('{{fields}}', names.join(', '));
const hintShown = (tree: Tree) => findAll(tree, (p) => typeof p.children === 'string' && p.children.startsWith(hint([]))).map((n) => n.props.children);

beforeEach(() => {
  useOnboardingStore.getState().reset();
  jest.mocked(router.push).mockClear();
});

test('an untouched form: Continue is disabled and the hint names all three', () => {
  const tree = renderScreen(<MeasurementsScreen />);

  expect(continueDisabled(tree)).toBe(true);
  expect(hintShown(tree)).toContain(hint([NAMES.age, NAMES.height, NAMES.weight]));
});

test.each(['age', 'height', 'weight'] as const)('only %s missing: Continue is disabled and the hint names that field alone', (missing) => {
  const tree = renderScreen(<MeasurementsScreen />);
  fillAllBut(tree, missing);

  expect(continueDisabled(tree)).toBe(true);
  expect(hintShown(tree)).toContain(hint([NAMES[missing]]));
});

test.each([
  ['age', '12', m.ageRange.replace('{{min}}', '13').replace('{{max}}', '120')],
  ['height', '99', m.heightRangeCm.replace('{{min}}', '100').replace('{{max}}', '250')],
  ['weight', '29', m.weightRangeKg.replace('{{min}}', '30').replace('{{max}}', '300')],
] as const)('%s typed out of range: Continue is disabled and the field says why, with no hint', (field, typed, reason) => {
  const tree = renderScreen(<MeasurementsScreen />);
  fillAllBut(tree);
  type(tree, field, typed);

  expect(continueDisabled(tree)).toBe(true);
  expect(allText(tree)).toContain(reason);
  expect(hintShown(tree)).toEqual([]);
});

test('all three valid: Continue is enabled with no hint, and goes on once sex is chosen', () => {
  const tree = renderScreen(<MeasurementsScreen />);
  fillAllBut(tree);

  expect(continueDisabled(tree)).toBe(false);
  expect(hintShown(tree)).toEqual([]);

  act(() => (findAll(tree, (p) => p.accessibilityLabel === m.sexMale)[0].props.onPress as () => void)());
  act(() => (buttonWithTitle(tree, m.continue)!.props.onPress as () => void)());
  expect(router.push).toHaveBeenCalledWith('/onboarding/body-type');
});

test('blank measurements never produce targets', () => {
  useOnboardingStore.setState({ sex: 'male', activity_level: 'moderate' });
  const measurements = renderScreen(<MeasurementsScreen />);
  type(measurements, 'age', VALID.age);
  expect(continueDisabled(measurements)).toBe(true);
  expect(useOnboardingStore.getState().height_cm ?? null).toBeNull();
  expect(useOnboardingStore.getState().weight_kg ?? null).toBeNull();

  const targets = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <TargetsScreen />
    </SafeAreaProvider>,
  );
  expect(allText(targets)).not.toMatch(new RegExp(en.labelScan.totalKcal.replace('{{kcal}}', '[\\d,]+')));
  expect(allText(targets)).toContain(en.onboarding.validation.heightMissing);
  expect(buttonWithTitle(targets, en.onboarding.targets.accept)).toBeUndefined();
});
