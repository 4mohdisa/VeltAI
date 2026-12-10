// Row 31, round 644: under Reduce Motion the Activity step moves on at once, so a quick
// second tap on a card must not push Training days a second time; Back from it would land
// on another Training days instead of Activity.
import { router } from 'expo-router';

import ActivityScreen from '@/app/onboarding/activity';
import en from '@/lib/i18n/locales/en.json';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));

beforeEach(() => {
  useOnboardingStore.getState().reset();
});

test('two quick taps on an activity card under Reduce Motion push Training days once', () => {
  const tree = renderScreen(<ActivityScreen />);
  const card = findAll(
    tree,
    (p) => p.accessibilityLabel === en.onboarding.activityModerate && typeof p.onPress === 'function',
  )[0];

  act(() => {
    (card.props.onPress as () => void)();
    (card.props.onPress as () => void)();
  });

  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/onboarding/training-days');
  expect(useOnboardingStore.getState().activity_level).toBe('moderate');
});
