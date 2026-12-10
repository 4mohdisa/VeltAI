// Row 31, round 662: with no Clerk key the sign-up screen falls back to three buttons that
// all continue to Measurements. A quick second tap must not push Measurements a second
// time; Back would land on another Measurements instead of Signup. Coming back to Signup
// arms the push again.
import { router } from 'expo-router';

import SignupScreen from '@/app/onboarding/signup';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, renderScreen } from './helpers';

const mockFocusCallbacks = new Set<() => void>();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  usePathname: () => '/onboarding/signup',
  useFocusEffect: (cb: () => void) => {
    mockFocusCallbacks.add(cb);
    jest.requireActual('react').useEffect(cb, [cb]);
  },
  Href: {},
}));

jest.mock('@/lib/auth/clerkEnv', () => ({ isClerkEnabled: () => false }));
jest.mock('@clerk/clerk-expo', () => ({ useAuth: () => ({ isSignedIn: false }) }));

beforeEach(() => {
  mockFocusCallbacks.clear();
});

const pressGoogle = (tree: ReturnType<typeof renderScreen>) =>
  buttonWithTitle(tree, en.signup.continueGoogle)!.props.onPress as () => void;

test('two quick taps on Continue with Google push Measurements once', () => {
  const tree = renderScreen(<SignupScreen />);
  const tap = pressGoogle(tree);

  act(() => {
    tap();
    tap();
  });

  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/onboarding/measurements');
});

test('coming back to Signup lets a button move on again', () => {
  const tree = renderScreen(<SignupScreen />);

  act(() => pressGoogle(tree)());
  act(() => mockFocusCallbacks.forEach((cb) => cb()));
  act(() => pressGoogle(tree)());

  expect(router.push).toHaveBeenCalledTimes(2);
});
