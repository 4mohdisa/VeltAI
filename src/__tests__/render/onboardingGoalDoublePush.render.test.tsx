// Row 31, round 646: under Reduce Motion the Goal step moves on at once, so a quick
// second tap on a card must not push Activity a second time; Back from it would land
// on another Activity instead of Goal.
import { router } from 'expo-router';

import GoalScreen from '@/app/onboarding/goal';
import en from '@/lib/i18n/locales/en.json';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));

beforeEach(() => {
  useOnboardingStore.getState().reset();
});

test('two quick taps on a goal card under Reduce Motion push Activity once', () => {
  const tree = renderScreen(<GoalScreen />);
  const card = findAll(
    tree,
    (p) => p.accessibilityLabel === en.onboarding.goalMuscle && typeof p.onPress === 'function',
  )[0];

  act(() => {
    (card.props.onPress as () => void)();
    (card.props.onPress as () => void)();
  });

  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/onboarding/activity');
  expect(useOnboardingStore.getState().goal).toBe('muscle');
});
