// Row 31: the onboarding ft/in height boxes (src/app/onboarding/measurements.tsx) with 5 feet
// and inches the parser cannot read. The unreadable inches used to count as 0, so a 152 cm
// draft was stored for a height the user never gave. Now no height draft is stored, the
// inches error shows and Continue does not move on. Blank inches still read as 0 (5 ft flat),
// and 5 ft 6 in still stores 168 cm. Real screen and onboarding draft store. EXECUTES the screen.
import MeasurementsScreen from '@/app/onboarding/measurements';
import { router } from 'expo-router';
import en from '@/lib/i18n/locales/en.json';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, allText, buttonWithTitle, findAll, renderScreen } from './helpers';

const m = en.onboarding.measurements;
const inchesError = m.heightRangeIn.replace('{{min}}', '0').replace('{{max}}', '11');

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
  act(() => (buttonWithTitle(tree, m.continue)!.props.onPress as () => void)());
  return tree;
}

const storedHeight = () => useOnboardingStore.getState().height_cm ?? null;

test.each([
  ['letters', 'abc'],
  ['a digit and letters', '6x'],
  ['Arabic-Indic digits', '٦'],
  ['a negative sign', '-6'],
  ['a decimal', '6.5'],
])('5 ft with %s for inches stores no height, shows the inches error and does not continue', (_, inches) => {
  const tree = enter('5', inches);
  expect(storedHeight()).toBeNull();
  expect(allText(tree)).toContain(inchesError);
  expect(router.push).not.toHaveBeenCalled();
});

test('5 ft with blank inches is 5 ft flat: 152 cm is stored and Continue moves on', () => {
  const tree = enter('5', '');
  expect(storedHeight()).toBe(152);
  expect(allText(tree)).not.toContain(inchesError);
  expect(router.push).toHaveBeenCalled();
});

test('5 ft 6 in stores 168 cm and Continue moves on', () => {
  enter('5', '6');
  expect(storedHeight()).toBe(168);
  expect(router.push).toHaveBeenCalled();
});
