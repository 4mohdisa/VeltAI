// Sign up / sign in screen, Clerk path (Row 31 soak, round 665). Two presses in
// the same frame, before React re-renders with the busy state, must reach Clerk
// once: Send code, Verify, Resend, Apple and Google. Each first call is left
// pending so the second press lands while it is still in flight. No real
// network, no real Clerk calls.
import SignupScreen from '@/app/onboarding/signup';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: jest.fn(() => ({})),
  useFocusEffect: jest.fn(),
  usePathname: () => '/onboarding/signup',
  Href: {},
}));

jest.mock('@/lib/auth/clerkEnv', () => ({
  isClerkEnabled: () => true,
}));

const mockStartSSOFlow = jest.fn();
const mockCreate = jest.fn();
const mockPrepareEmail = jest.fn();
const mockAttempt = jest.fn();

jest.mock('@clerk/clerk-expo', () => ({
  useSSO: () => ({ startSSOFlow: (...args: unknown[]) => mockStartSSOFlow(...args) }),
  useSignUp: () => ({
    signUp: {
      create: (...args: unknown[]) => mockCreate(...args),
      prepareEmailAddressVerification: (...args: unknown[]) => mockPrepareEmail(...args),
      attemptEmailAddressVerification: (...args: unknown[]) => mockAttempt(...args),
    },
    setActive: jest.fn(),
    isLoaded: true,
  }),
  useSignIn: () => ({ signIn: undefined, setActive: jest.fn(), isLoaded: true }),
}));

jest.mock('@/lib/api', () => ({
  api: { onboarding: { get: jest.fn().mockResolvedValue({ completed: false }) } },
}));

const pending = () => new Promise<never>(() => {});

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

type Tree = ReturnType<typeof renderScreen>;

// Both presses use the handler from one render, as two taps in one frame do.
function doublePress(tree: Tree, title: string) {
  const onPress = buttonWithTitle(tree, title)!.props.onPress as () => void;
  act(() => {
    onPress();
    onPress();
  });
}

function typeInto(tree: Tree, label: string, value: string) {
  const field = findAll(tree, (p) => p.label === label)[0];
  act(() => (field.props.onChangeText as (t: string) => void)(value));
}

function reachEmailStage(): Tree {
  const tree = renderScreen(<SignupScreen />);
  act(() => (buttonWithTitle(tree, en.signup.continueEmail)!.props.onPress as () => void)());
  typeInto(tree, en.signup.emailLabel, 'guard-test@example.com');
  return tree;
}

async function reachCodeStage(): Promise<Tree> {
  const tree = reachEmailStage();
  act(() => (buttonWithTitle(tree, en.signup.sendCode)!.props.onPress as () => void)());
  await settle();
  mockCreate.mockClear();
  mockPrepareEmail.mockClear();
  return tree;
}

beforeEach(() => {
  mockStartSSOFlow.mockReset().mockImplementation(pending);
  mockCreate.mockReset().mockResolvedValue(undefined);
  mockPrepareEmail.mockReset().mockResolvedValue(undefined);
  mockAttempt.mockReset().mockImplementation(pending);
});

test.each([
  ['Apple', en.signup.continueApple, 'oauth_apple'],
  ['Google', en.signup.continueGoogle, 'oauth_google'],
])('a double tap on %s starts one SSO flow', async (_name, title, strategy) => {
  const tree = renderScreen(<SignupScreen />);
  doublePress(tree, title);
  await settle();
  expect(mockStartSSOFlow).toHaveBeenCalledTimes(1);
  expect(mockStartSSOFlow).toHaveBeenCalledWith({ strategy });
});

test('a double tap on Send code creates one sign-up', async () => {
  mockCreate.mockImplementation(pending);
  const tree = reachEmailStage();
  doublePress(tree, en.signup.sendCode);
  await settle();
  expect(mockCreate).toHaveBeenCalledTimes(1);
});

test('a double tap on Verify sends the code to Clerk once', async () => {
  const tree = await reachCodeStage();
  typeInto(tree, en.signup.codeLabel, '123456');
  doublePress(tree, en.signup.verify);
  await settle();
  expect(mockAttempt).toHaveBeenCalledTimes(1);
});

test('a double tap on Resend code asks Clerk for one new code', async () => {
  const tree = await reachCodeStage();
  mockPrepareEmail.mockImplementation(pending);
  doublePress(tree, en.signup.resendCode);
  await settle();
  expect(mockPrepareEmail).toHaveBeenCalledTimes(1);
});

test('after a Clerk call finishes, the next tap reaches Clerk again', async () => {
  const tree = await reachCodeStage();
  doublePress(tree, en.signup.resendCode);
  await settle();
  doublePress(tree, en.signup.resendCode);
  await settle();
  expect(mockPrepareEmail).toHaveBeenCalledTimes(2);
});
