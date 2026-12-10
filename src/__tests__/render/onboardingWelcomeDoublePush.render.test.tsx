// Row 31, round 660: a quick second tap on Get Started must not push the goal step a
// second time, and a second tap on Sign in must not push Signup twice; Back would land
// on another copy instead of Welcome. Coming back to Welcome arms the push again.
import { router } from 'expo-router';

import WelcomeScreen from '@/app/onboarding/index';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

const mockFocusCallbacks = new Set<() => void>();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  usePathname: () => '/onboarding',
  useFocusEffect: (cb: () => void) => {
    mockFocusCallbacks.add(cb);
    jest.requireActual('react').useEffect(cb, [cb]);
  },
  Href: {},
}));

jest.mock('@clerk/clerk-expo', () => ({ useAuth: () => ({ isSignedIn: false }) }));

beforeEach(() => {
  mockFocusCallbacks.clear();
});

const pressGetStarted = (tree: ReturnType<typeof renderScreen>) =>
  buttonWithTitle(tree, en.onboarding.welcomeGetStarted)!.props.onPress as () => void;
const pressSignIn = (tree: ReturnType<typeof renderScreen>) =>
  findAll(tree, (p) => p.accessibilityRole === 'link' && typeof p.onPress === 'function')[0].props
    .onPress as () => void;

test('two quick taps on Get Started push the goal step once', () => {
  const tree = renderScreen(<WelcomeScreen />);
  const tap = pressGetStarted(tree);

  act(() => {
    tap();
    tap();
  });

  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/onboarding/goal');
});

test('two quick taps on Sign in push Signup once', () => {
  const tree = renderScreen(<WelcomeScreen />);
  const tap = pressSignIn(tree);

  act(() => {
    tap();
    tap();
  });

  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/onboarding/signup?mode=signin');
});

test('coming back to Welcome lets Get Started move on again', () => {
  const tree = renderScreen(<WelcomeScreen />);

  act(() => pressGetStarted(tree)());
  act(() => mockFocusCallbacks.forEach((cb) => cb()));
  act(() => pressGetStarted(tree)());

  expect(router.push).toHaveBeenCalledTimes(2);
});
