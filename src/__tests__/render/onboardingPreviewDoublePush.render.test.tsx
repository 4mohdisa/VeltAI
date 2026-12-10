// Row 31, round 659: a quick second tap on Create account must not push Signup a second time;
// Back from it would land on another Signup instead of Preview. Coming back to Preview
// arms Create account again.
import { router } from 'expo-router';

import PreviewScreen from '@/app/onboarding/preview';
import en from '@/lib/i18n/locales/en.json';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, buttonWithTitle, renderScreen } from './helpers';

const mockFocusCallbacks = new Set<() => void>();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  usePathname: () => '/onboarding/preview',
  useFocusEffect: (cb: () => void) => {
    mockFocusCallbacks.add(cb);
    jest.requireActual('react').useEffect(cb, [cb]);
  },
  Href: {},
}));

beforeEach(() => {
  mockFocusCallbacks.clear();
  useOnboardingStore.getState().reset();
  useOnboardingStore.getState().setCuisines(['south_asian']);
});

const pressCreateAccount = (tree: ReturnType<typeof renderScreen>) =>
  buttonWithTitle(tree, en.onboarding.preview.createAccount)!.props.onPress as () => void;

test('two quick taps on Create account push Signup once', () => {
  const tree = renderScreen(<PreviewScreen />);
  const tap = pressCreateAccount(tree);

  act(() => {
    tap();
    tap();
  });

  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/onboarding/signup');
});

test('coming back to Preview lets Create account move on again', () => {
  const tree = renderScreen(<PreviewScreen />);

  act(() => pressCreateAccount(tree)());
  act(() => mockFocusCallbacks.forEach((cb) => cb()));
  act(() => pressCreateAccount(tree)());

  expect(router.push).toHaveBeenCalledTimes(2);
});
