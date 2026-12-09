// Row 31: the onboarding age box (src/app/onboarding/measurements.tsx) with digits the parser
// cannot read, huge, empty, decimal, negative, out of range and trailing-junk input.
// Nothing becomes NaN or Infinity, in the store or on screen, and none of them continues.
// A typed age out of range is still kept as a draft while typing, by design (see the
// persist effect in the screen); Continue refuses it. EXECUTES the screen.
import MeasurementsScreen from '@/app/onboarding/measurements';
import { router } from 'expo-router';
import en from '@/lib/i18n/locales/en.json';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, allText, buttonWithTitle, findAll, renderScreen } from './helpers';

const m = en.onboarding.measurements;

beforeEach(() => {
  useOnboardingStore.getState().reset();
  useOnboardingStore.getState().setMeasurements({ sex: 'female', height_cm: 170, weight_kg: 70 });
  jest.mocked(router.push).mockClear();
});

function enter(age: string) {
  const tree = renderScreen(<MeasurementsScreen />);
  const field = findAll(tree, (p) => p.label === m.ageLabel && typeof p.onChangeText === 'function')[0];
  act(() => (field.props.onChangeText as (t: string) => void)(age));
  return tree;
}

const continueButton = (tree: ReturnType<typeof renderScreen>) => buttonWithTitle(tree, m.continue)!;

const storedAge = () => useOnboardingStore.getState().age ?? null;

test.each([
  ['Arabic-Indic digits', '١٢'],
  ['Devanagari digits', '२५'],
  ['empty', ''],
  ['spaces only', '   '],
  ['a negative age', '-25'],
  ['zero', '0'],
  ['an age under 13', '12'],
  ['an age over 120', '121'],
  ['a decimal age', '25.7'],
  ['trailing letters', '30abc'],
  ['the word Infinity', 'Infinity'],
  ['an exponent', '3e1'],
  ['a 30 digit age', '9'.repeat(30)],
  ['a 400 digit age', '9'.repeat(400)],
])('%s never stores NaN or Infinity, and does not continue', (_, age) => {
  const tree = enter(age);
  expect(continueButton(tree).props.disabled).toBe(true);
  const stored = storedAge();
  expect(stored === null || Number.isSafeInteger(stored)).toBe(true);
  // The box may echo what was typed ("Infinity"); everything else must not.
  expect(allText(tree).replace(`"value":${JSON.stringify(age)}`, '')).not.toMatch(/NaN|Infinity|∞|e\+/);
  expect(router.push).not.toHaveBeenCalled();
});

test('a valid age stores the whole number and continues', () => {
  const tree = enter(' 30 ');
  act(() => (continueButton(tree).props.onPress as () => void)());
  expect(storedAge()).toBe(30);
  expect(router.push).toHaveBeenCalled();
});

test('a 30 digit age is not restored as an exponent after a remount', () => {
  enter('9'.repeat(30));
  const tree = renderScreen(<MeasurementsScreen />);
  const field = findAll(tree, (p) => p.label === m.ageLabel && typeof p.onChangeText === 'function')[0];
  expect(String(field.props.value)).not.toMatch(/e\+|Infinity|NaN/);
});
