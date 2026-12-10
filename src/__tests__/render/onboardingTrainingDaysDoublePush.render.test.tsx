// Row 31, round 649: a quick second tap on Continue must not push Cuisine a second time;
// Back from it would land on another Cuisine instead of Training days. Coming back to
// Training days arms Continue again.
import { router } from 'expo-router';

import TrainingDaysScreen from '@/app/onboarding/training-days';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, renderScreen } from './helpers';

const mockFocusCallbacks = new Set<() => void>();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  usePathname: () => '/onboarding/training-days',
  useFocusEffect: (cb: () => void) => {
    mockFocusCallbacks.add(cb);
    jest.requireActual('react').useEffect(cb, [cb]);
  },
  Href: {},
}));

beforeEach(() => {
  mockFocusCallbacks.clear();
});

const pressContinue = (tree: ReturnType<typeof renderScreen>) =>
  buttonWithTitle(tree, en.onboarding.measurements.continue)!.props.onPress as () => void;

test('two quick taps on Continue push Cuisine once', () => {
  const tree = renderScreen(<TrainingDaysScreen />);
  const tap = pressContinue(tree);

  act(() => {
    tap();
    tap();
  });

  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/onboarding/cuisine');
});

test('coming back to Training days lets Continue move on again', () => {
  const tree = renderScreen(<TrainingDaysScreen />);

  act(() => pressContinue(tree)());
  act(() => mockFocusCallbacks.forEach((cb) => cb()));
  act(() => pressContinue(tree)());

  expect(router.push).toHaveBeenCalledTimes(2);
});
