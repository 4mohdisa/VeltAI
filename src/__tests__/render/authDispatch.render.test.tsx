// What tells the auth machine who is here (PHASE4_ROWS.md row 31). EXECUTES the real
// launch gate, sign up screen, paywall, AppStateProvider, ClerkBridge and API client.
// The screens dispatch COLD_START, SIGNED_IN and ONBOARDING_COMPLETED and still own the
// routing; once the machine knows of a session, a 401 in mid use and the 30 minute
// check reach it. Being offline ends no session. Clerk, billing and fetch are mocked.
import { useEffect, type ReactElement } from 'react';
import { AppState as RNAppState, Text, type AppStateStatus } from 'react-native';
import { router } from 'expo-router';

import Index from '@/app/index';
import PaywallScreen from '@/app/onboarding/paywall';
import SignupScreen from '@/app/onboarding/signup';
import { showToast } from '@/components/display/toastStore';
import { useAppState } from '@/lib/auth/appState';
import { ClerkBridge } from '@/lib/auth/ClerkBridge';
import type { AuthState } from '@/lib/auth/machine';
import { api } from '@/lib/api';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests } from '@/lib/offline/queue';
import { setHasCompletedOnboarding } from '@/lib/storage/secureStore';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => {
  const { Text: MockText } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
    Redirect: ({ href }: { href: string }) => <MockText>{`redirect:${href}`}</MockText>,
    useLocalSearchParams: () => ({ mode: 'signin' }),
    usePathname: () => '/',
  };
});

jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonCard: () => null, SkeletonList: () => null }));
jest.mock('@/components/display/toastStore', () => ({
  ...jest.requireActual('@/components/display/toastStore'),
  showToast: jest.fn(),
}));
jest.mock('@/lib/billing/purchases', () => ({
  isBillingEnabled: () => false,
  onAuthUserChanged: jest.fn().mockResolvedValue(undefined),
  TRIAL_DAYS: 7,
}));
jest.mock('@/lib/auth/clerkEnv', () => ({ isClerkEnabled: () => true }));

const mockGetToken = jest.fn();
const mockSignOut = jest.fn();
const mockAuth = { isLoaded: true, isSignedIn: true, userId: 'user_test' as string | null };
jest.mock('@clerk/clerk-expo', () => ({
  useAuth: () => ({ ...mockAuth, getToken: mockGetToken, signOut: mockSignOut }),
  useSSO: () => ({ startSSOFlow: jest.fn() }),
  useSignUp: () => ({ signUp: undefined, setActive: jest.fn(), isLoaded: true }),
  useSignIn: () => ({
    signIn: {
      create: async () => ({ supportedFirstFactors: [{ strategy: 'email_code', emailAddressId: 'e1' }] }),
      prepareFirstFactor: async () => undefined,
      attemptFirstFactor: async () => ({ status: 'complete', createdSessionId: 'sess_test' }),
    },
    setActive: async () => undefined,
    isLoaded: true,
  }),
}));

const SIGN_IN = '/onboarding/signup?mode=signin';
const SAVED_STEP = '/onboarding/measurements';
const THIRTY_MINUTES = 30 * 60 * 1000;

let authState: AuthState;
/** Every state the machine has been in. */
let states: AuthState[];
function Probe(): null {
  const { auth } = useAppState();
  useEffect(() => {
    authState = auth;
    states.push(auth);
  }, [auth]);
  return null;
}

let setAppState: (next: AppStateStatus) => void;
let fetchSpy: jest.SpyInstance;

const answer = (status: number, body: unknown) =>
  fetchSpy.mockImplementation(async () => new Response(JSON.stringify(body), { status }));
const onboarded = (completed: boolean) => answer(200, { data: { completed }, error: null });
const refuse = () => answer(401, { data: null, error: 'invalid token' });
const offline = () => fetchSpy.mockRejectedValue(new TypeError('Network request failed'));

const pass = (ms = 0) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));

const app = (screen: ReactElement | null): ReactElement => (
  <>
    <ClerkBridge />
    <Probe />
    {screen}
  </>
);
async function open(screen: ReactElement) {
  const tree = renderScreen(app(screen));
  await pass();
  return tree;
}

function destination(tree: ReturnType<typeof renderScreen>): string | undefined {
  const redirect = tree.root.findAllByType(Text).find((n) => String(n.props.children).startsWith('redirect:'));
  return redirect && String(redirect.props.children).slice('redirect:'.length);
}

async function press(tree: ReturnType<typeof renderScreen>, title: string) {
  act(() => (buttonWithTitle(tree, title)!.props.onPress as () => void)());
  await pass();
}
const type = (tree: ReturnType<typeof renderScreen>, label: string, text: string) =>
  act(() => (findAll(tree, (p) => p.label === label)[0].props.onChangeText as (t: string) => void)(text));

async function signInByEmail(tree: ReturnType<typeof renderScreen>) {
  await press(tree, en.signup.continueEmail);
  type(tree, en.signup.emailLabel, 'dispatch@example.com');
  await press(tree, en.signup.sendCode);
  type(tree, en.signup.codeLabel, '123456');
  await press(tree, en.signup.verify);
}

async function away(ms: number) {
  act(() => setAppState('background'));
  await pass(ms);
  act(() => setAppState('active'));
  await pass();
}

function expectSessionKept() {
  expect(authState).toBe('signedIn');
  expect(mockSignOut).not.toHaveBeenCalled();
  expect(router.replace).not.toHaveBeenCalled();
}
function expectSessionExpired() {
  expect(authState).toBe('signedOut');
  expect(mockSignOut).toHaveBeenCalledTimes(1);
  expect(router.replace).toHaveBeenCalledWith(SIGN_IN);
  expect(showToast).toHaveBeenCalledWith({ message: en.onboarding.sessionExpired, tone: 'info' });
}

beforeEach(async () => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  states = [];
  Object.assign(mockAuth, { isSignedIn: true, userId: 'user_test' });
  mockGetToken.mockReset().mockResolvedValue('fake-token');
  mockSignOut.mockReset().mockImplementation(async () => {
    Object.assign(mockAuth, { isSignedIn: false, userId: null });
  });
  fetchSpy = jest.spyOn(globalThis, 'fetch');
  jest.spyOn(RNAppState, 'addEventListener').mockImplementation((event, listener) => {
    if (event === 'change') setAppState = listener as (next: AppStateStatus) => void;
    return { remove: () => undefined } as ReturnType<typeof RNAppState.addEventListener>;
  });
  await __resetForTests();
  await setHasCompletedOnboarding(false);
  useOnboardingStore.getState().reset();
  useOnboardingStore.getState().setLastStep(SAVED_STEP);
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('cold start, from the launch gate', () => {
  test('signed in and onboarded: signed in, and the gate alone routes to the tabs', async () => {
    onboarded(true);
    expect(destination(await open(<Index />))).toBe('/(tabs)');
    expect(states).toEqual(['unknown', 'signedIn']);
    expectSessionKept();
  });

  test('signed in, not onboarded: onboarding, resumed at the saved step', async () => {
    onboarded(false);
    expect(destination(await open(<Index />))).toBe(SAVED_STEP);
    expect(states).toEqual(['unknown', 'onboarding']);
    expect(router.replace).not.toHaveBeenCalled();
  });

  test('signed out: signed out, with nothing asked of the server', async () => {
    Object.assign(mockAuth, { isSignedIn: false, userId: null });
    expect(destination(await open(<Index />))).toBe(SAVED_STEP);
    expect(states).toEqual(['unknown', 'signedOut']);
    expect(router.replace).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test('no plan grants access: the paywall, with the session known', async () => {
    answer(402, { data: null, error: { message: 'subscription required', reason: 'expired' } });
    expect(destination(await open(<Index />))).toContain('/onboarding/paywall');
    expect(states).toEqual(['unknown', 'onboarding']);
  });

  test('offline, onboarded on this device: signed in, and the silent check ends nothing', async () => {
    await setHasCompletedOnboarding(true);
    mockGetToken.mockResolvedValue(null); // what Clerk answers offline
    offline();
    const tree = await open(<Index />);
    await pass(10_000);
    expect(destination(tree)).toBe('/(tabs)');
    expect(states).toEqual(['unknown', 'signedIn']);
    expectSessionKept();
  });
});

describe('a sign in, from the sign up screen', () => {
  test.each([
    ['onboarded', true, 'signedIn'],
    ['not onboarded', false, 'onboarding'],
  ])('%s: the machine learns of it', async (_name, completed, state) => {
    Object.assign(mockAuth, { isSignedIn: false, userId: null });
    const tree = await open(<Index />);
    expect(authState).toBe('signedOut');
    onboarded(completed);
    act(() => tree.update(app(<SignupScreen />)));
    await signInByEmail(tree);
    expect(states).toEqual(['unknown', 'signedOut', state]);
    if (completed) expect(jest.mocked(router.replace).mock.calls).toEqual([['/(tabs)']]);
    else expect(router.replace).not.toHaveBeenCalled();
  });

  test('refused by the plan gate: the machine learns of it, and the paywall opens', async () => {
    Object.assign(mockAuth, { isSignedIn: false, userId: null });
    const tree = await open(<Index />);
    answer(402, { data: null, error: { message: 'subscription required', reason: 'expired' } });
    act(() => tree.update(app(<SignupScreen />)));
    await signInByEmail(tree);
    expect(states).toEqual(['unknown', 'signedOut', 'onboarding']);
    expect(router.push).toHaveBeenCalledWith(expect.stringContaining('/onboarding/paywall'));
  });
});

describe('onboarding finished, from the paywall', () => {
  beforeEach(() => {
    const { setMeasurements, setActivity, setGoal } = useOnboardingStore.getState();
    setMeasurements({ age: 30, sex: 'male', height_cm: 180, weight_kg: 80 });
    setActivity('moderate');
    setGoal('lose');
  });
  async function finish() {
    onboarded(false);
    const tree = await open(<Index />);
    expect(authState).toBe('onboarding');
    act(() => tree.update(app(<PaywallScreen />)));
    return tree;
  }
  const submit = (tree: ReturnType<typeof renderScreen>) => press(tree, en.onboarding.measurements.continue);

  test('answers the server saved: signed in, and the paywall alone routes', async () => {
    const tree = await finish();
    onboarded(true);
    await submit(tree);
    expect(states).toEqual(['unknown', 'onboarding', 'signedIn']);
    expect(router.push).toHaveBeenCalledWith('/onboarding/done');
    expect(router.replace).not.toHaveBeenCalled();
  });

  test('a record already on the server: signed in', async () => {
    useOnboardingStore.getState().setMeasurements({ age: null });
    const tree = await finish();
    onboarded(true);
    await submit(tree);
    expect(states).toEqual(['unknown', 'onboarding', 'signedIn']);
    expect(jest.mocked(router.replace).mock.calls).toEqual([['/(tabs)']]);
  });

  test('answers the server refused: still onboarding', async () => {
    const tree = await finish();
    answer(500, { data: null, error: 'down' });
    await submit(tree);
    expect(states).toEqual(['unknown', 'onboarding']);
  });
});

describe('a 401 in mid use', () => {
  beforeEach(async () => {
    onboarded(true);
    await open(<Index />);
    expect(authState).toBe('signedIn');
    refuse();
  });
  const use = (calls = 1) =>
    act(async () => {
      await Promise.allSettled(Array.from({ length: calls }, () => api.savedFoods.list()));
    });

  test.each([1, 3])('a session that cannot be refreshed ends once, and opens sign in (%s requests)', async (calls) => {
    mockGetToken.mockResolvedValue(null);
    await use(calls);
    await pass();
    expect(states).toEqual(['unknown', 'signedIn', 'expired', 'signedOut']);
    expectSessionExpired();
  });

  test('a session that refreshes goes on', async () => {
    await use();
    await pass();
    expect(states).toEqual(['unknown', 'signedIn', 'expired', 'signedIn']);
    expectSessionKept();
  });

  test.each([
    ['the network is gone', offline],
    ['the server is down', () => answer(503, { data: null, error: 'down' })],
    ['the server accepts the session', () => onboarded(true)],
  ])('a refresh that gets no token ends nothing when %s', async (_name, then) => {
    let answerRefresh: (token: string | null) => void = () => undefined;
    mockGetToken
      .mockResolvedValueOnce('fake-token') // the request's own token
      .mockResolvedValueOnce(null) // the API client's refresh
      .mockImplementationOnce(() => new Promise((resolve) => (answerRefresh = resolve))) // the machine's
      .mockResolvedValue(null);
    await use();
    expect(authState).toBe('expired');

    then();
    await act(async () => answerRefresh(null));
    await pass(10_000);
    expect(states).toEqual(['unknown', 'signedIn', 'expired', 'signedIn']);
    expectSessionKept();
    expect(showToast).not.toHaveBeenCalled();
  });
});

describe('the 30 minute check', () => {
  beforeEach(async () => {
    onboarded(true);
    await open(<Index />);
    expect(authState).toBe('signedIn');
    mockGetToken.mockClear();
  });

  test('a session that is over ends, and opens sign in', async () => {
    mockGetToken.mockResolvedValue(null);
    refuse();
    await away(THIRTY_MINUTES + 1);
    expectSessionExpired();
  });

  test('a session still valid goes on, and each return checks again', async () => {
    await away(THIRTY_MINUTES + 1);
    expect(mockGetToken).toHaveBeenCalledTimes(1);
    await away(THIRTY_MINUTES + 1);
    expect(mockGetToken).toHaveBeenCalledTimes(2);
    expectSessionKept();
  });

  test('a shorter time away checks nothing', async () => {
    await away(THIRTY_MINUTES);
    expect(mockGetToken).not.toHaveBeenCalled();
    expectSessionKept();
  });

  test.each([
    ['no network', offline],
    ['a server that is down', () => answer(503, { data: null, error: 'down' })],
  ])('%s: a null token ends nothing', async (_name, fail) => {
    mockGetToken.mockResolvedValue(null);
    fail();
    await away(THIRTY_MINUTES + 1);
    await pass(10_000);
    expect(states).toEqual(['unknown', 'signedIn']);
    expectSessionKept();
  });
});
