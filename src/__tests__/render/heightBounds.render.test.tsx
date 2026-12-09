// Row 31, round 1082: the onboarding ft/in height boxes (src/app/onboarding/measurements.tsx)
// with digits the parser cannot read, huge, empty, decimal, negative and out of range input.
// Nothing becomes NaN or Infinity, in the store or on screen, and none of them continues.
// A typed height out of range is still kept as a draft while typing, by design (see the
// persist effect in the screen); Continue refuses it. EXECUTES the screen.
import MeasurementsScreen from '@/app/onboarding/measurements';
import { router } from 'expo-router';
import en from '@/lib/i18n/locales/en.json';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, allText, buttonWithTitle, findAll, renderScreen } from './helpers';

const m = en.onboarding.measurements;

beforeEach(() => {
  useOnboardingStore.getState().reset();
  useOnboardingStore.getState().setMeasurements({ age: 30, sex: 'female', weight_kg: 70, height_unit: 'ftin' });
  jest.mocked(router.push).mockClear();
});

function enter(feet: string, inches: string) {
  const tree = renderScreen(<MeasurementsScreen />);
  const field = (label: string) =>
    findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onChangeText === 'function')[0];
  act(() => (field(m.heightFeetA11y).props.onChangeText as (t: string) => void)(feet));
  act(() => (field(m.heightInchesA11y).props.onChangeText as (t: string) => void)(inches));
  return tree;
}

const continueButton = (tree: ReturnType<typeof renderScreen>) => buttonWithTitle(tree, m.continue)!;
const pressContinue = (tree: ReturnType<typeof renderScreen>) =>
  act(() => (continueButton(tree).props.onPress as () => void)());

const storedHeight = () => useOnboardingStore.getState().height_cm ?? null;

test.each([
  ['Arabic-Indic digits', '٥', '١١'],
  ['Devanagari digits', '५', '११'],
  ['a huge feet and inches', '9999', '999'],
  ['empty boxes', '', ''],
  ['a decimal point', '5.', '.'],
  ['a negative sign', '-5', '-3'],
  ['a height under 100 cm', '3', '0'],
  ['a height over 250 cm', '8', '11'],
])('%s never stores NaN or Infinity, and does not continue', (_, feet, inches) => {
  const tree = enter(feet, inches);
  expect(continueButton(tree).props.disabled).toBe(true);
  const cm = storedHeight();
  expect(cm === null || Number.isFinite(cm)).toBe(true);
  expect(allText(tree)).not.toMatch(/NaN|Infinity|∞/);
  expect(router.push).not.toHaveBeenCalled();
});

test('feet too large to convert store no height and never show Infinity in cm', () => {
  const tree = enter('1' + '0'.repeat(308), '0');
  expect(continueButton(tree).props.disabled).toBe(true);
  expect(storedHeight()).toBeNull();
  act(() => (findAll(tree, (p) => p.accessibilityLabel === 'cm')[0].props.onPress as () => void)());
  expect(allText(tree)).not.toMatch(/NaN|Infinity|∞/);
  expect(router.push).not.toHaveBeenCalled();
});

test.each([
  ['a digit and letters', '5x'],
  ['a decimal', '5.5'],
])('feet with %s store no height draft', (_, feet) => {
  const tree = enter(feet, '0');
  expect(continueButton(tree).props.disabled).toBe(true);
  expect(storedHeight()).toBeNull();
  expect(router.push).not.toHaveBeenCalled();
});

test('5 feet and 0 inches store 152 cm', () => {
  pressContinue(enter('5', '0'));
  expect(storedHeight()).toBe(152);
});
