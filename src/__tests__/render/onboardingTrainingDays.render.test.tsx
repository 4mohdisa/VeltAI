// Onboarding "Training days" step — single-select cards with a default, then Continue.
import TrainingDaysScreen from '@/app/onboarding/training-days';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { router } from 'expo-router';
import { ScrollView } from 'react-native';
import { act, allText, buttonWithTitle, findAll, renderScreen } from './helpers';

// Every asset is the number 1 under jest-expo; naming each training image tells them apart.
jest.mock('../../../assets/onboarding/training_0.png', () => 'training_0');
jest.mock('../../../assets/onboarding/training_1_2.png', () => 'training_1_2');
jest.mock('../../../assets/onboarding/training_3_4.png', () => 'training_3_4');
jest.mock('../../../assets/onboarding/training_5_plus.png', () => 'training_5_plus');

const card = (tree: ReturnType<typeof renderScreen>, label: string) =>
  findAll(tree, (p) => p.accessibilityLabel === label)[0];

beforeEach(() => {
  useOnboardingStore.getState().reset();
});

test('the headline renders and 3 to 4 days is selected by default', () => {
  const tree = renderScreen(<TrainingDaysScreen />);
  expect(allText(tree)).toContain('How many days a week do you train?');
  expect(card(tree, '3 to 4 days').props.accessibilityState).toEqual({ selected: true });
  expect(card(tree, '0 days').props.accessibilityState).toEqual({ selected: false });
});

test('tapping an option selects it', () => {
  const tree = renderScreen(<TrainingDaysScreen />);
  act(() => (card(tree, '5 or more days').props.onPress as () => void)());

  expect(card(tree, '5 or more days').props.accessibilityState).toEqual({ selected: true });
  expect(card(tree, '3 to 4 days').props.accessibilityState).toEqual({ selected: false });
});

test('Continue is enabled after a selection', () => {
  const tree = renderScreen(<TrainingDaysScreen />);
  act(() => (card(tree, '1 to 2 days').props.onPress as () => void)());

  expect(buttonWithTitle(tree, 'Continue')!.props.disabled).toBeFalsy();
});

test('Continue keeps the chosen value and moves to the next step', () => {
  const tree = renderScreen(<TrainingDaysScreen />);
  act(() => (card(tree, '0 days').props.onPress as () => void)());
  act(() => (buttonWithTitle(tree, 'Continue')!.props.onPress as () => void)());

  expect(useOnboardingStore.getState().training_days).toBe('days_0');
  expect(router.push).toHaveBeenCalledWith('/onboarding/cuisine');
});

test('each training-day card shows its own clay image (row 36)', () => {
  const tree = renderScreen(<TrainingDaysScreen />);
  const shown = (label: string) => [
    ...new Set(card(tree, label).findAll((n) => typeof n.props.source === 'string').map((n) => n.props.source as string)),
  ];
  expect(['0 days', '1 to 2 days', '3 to 4 days', '5 or more days'].map((label) => [label, shown(label)])).toEqual([
    ['0 days', ['training_0']],
    ['1 to 2 days', ['training_1_2']],
    ['3 to 4 days', ['training_3_4']],
    ['5 or more days', ['training_5_plus']],
  ]);
});

// Soak round 7: the header, a two-line title, four image cards and the Continue
// footer need about 764 pt, more than a 4.7 inch phone has. The cards scroll
// above the footer, so the last option can always be reached.
test('the training-day cards sit in a scroll view, so the last one is reachable on a short screen', () => {
  const tree = renderScreen(<TrainingDaysScreen />);
  const scrollers = tree.root.findAllByType(ScrollView);
  expect(scrollers).toHaveLength(1);
  for (const label of ['0 days', '5 or more days']) {
    expect(scrollers[0].findAll((n) => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function').length).toBeGreaterThan(0);
  }
  expect(scrollers[0].findAll((n) => n.props.accessibilityLabel === 'Continue')).toHaveLength(0);
});
