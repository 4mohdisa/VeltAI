// Measurements step, kg/lb switch: a comma-decimal keyboard types 2,5, and the
// switch converted only the 2 (parseFloat stops at the comma), so 2,5 kg became
// 4.4 lb instead of 5.5 lb.
import MeasurementsScreen from '@/app/onboarding/measurements';
import en from '@/lib/i18n/locales/en.json';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, findAll, renderScreen } from './helpers';

const m = en.onboarding.measurements;

beforeEach(() => {
  useOnboardingStore.getState().reset();
});

function typeThenSwitchToLb(typed: string) {
  const tree = renderScreen(<MeasurementsScreen />);
  const weightBox = () =>
    findAll(
      tree,
      (p) =>
        (p.accessibilityLabel === m.weightKgA11y || p.accessibilityLabel === m.weightLbA11y) &&
        typeof p.onChangeText === 'function',
    )[0];
  act(() => (weightBox().props.onChangeText as (v: string) => void)(typed));
  const unitSwitch = findAll(tree, (p) => p.value === 'kg' && typeof p.onChange === 'function')[0];
  act(() => (unitSwitch.props.onChange as (v: string) => void)('lb'));
  return weightBox().props.value as string;
}

test('2,5 kg switches to 5.5 lb, the same as 2.5 kg', () => {
  expect(typeThenSwitchToLb('2,5')).toBe('5.5');
  expect(useOnboardingStore.getState().weight_kg).toBe(2.5);
});

test('a plain 72.5 kg still converts', () => {
  expect(typeThenSwitchToLb('72.5')).toBe('159.8');
  expect(useOnboardingStore.getState().weight_kg).toBe(72.5);
});

test('unparseable input is left as typed and never saved as a weight', () => {
  expect(typeThenSwitchToLb('abc')).toBe('abc');
  expect(useOnboardingStore.getState().weight_kg).toBeNull();
});

test('a comma-decimal height in cm is read as a point, not cut at the comma', () => {
  const tree = renderScreen(<MeasurementsScreen />);
  const heightBox = findAll(tree, (p) => p.accessibilityLabel === m.heightCmA11y && typeof p.onChangeText === 'function')[0];
  act(() => (heightBox.props.onChangeText as (v: string) => void)('172,5'));
  expect(useOnboardingStore.getState().height_cm).toBe(173);
});
