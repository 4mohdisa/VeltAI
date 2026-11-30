// Onboarding answers after an expired session (PHASE4_ROWS.md row 2b). EXECUTES
// the real AppStateProvider and ClerkBridge. When a session cannot be refreshed,
// or Clerk ends it on its own, the user goes to sign in with the session expired
// message and the in-progress onboarding answers survive. A refresh that works
// changes nothing, and a deliberate sign-out still clears them. They stay with the
// account that gave them: another one signing in clears them (row 31). Nor does a session
// check or refresh of one account, answered late, touch the next one's session.
import { useEffect, type ReactElement } from 'react';
import { router } from 'expo-router';

import { showToast } from '@/components/display/toastStore';
import { AppStateProvider, useAppState } from '@/lib/auth/appState';
import { ClerkBridge } from '@/lib/auth/ClerkBridge';
import type { AuthEvent, AuthState } from '@/lib/auth/machine';
import en from '@/lib/i18n/locales/en.json';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, renderScreen } from './helpers';

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));

jest.mock('@/components/display/toastStore', () => ({
  ...jest.requireActual('@/components/display/toastStore'),
  showToast: jest.fn(),
}));

jest.mock('@/lib/billing/purchases', () => ({
  onAuthUserChanged: jest.fn().mockResolvedValue(undefined),
}));

const mockGetToken = jest.fn();
const mockSignOut = jest.fn();
const mockAuth = { isLoaded: true, isSignedIn: true, userId: 'user_test' };
jest.mock('@clerk/clerk-expo', () => ({
  useAuth: () => ({ ...mockAuth, getToken: mockGetToken, signOut: mockSignOut }),
}));

const SIGN_IN = '/onboarding/signup?mode=signin';
const SAVED_STEP = '/onboarding/measurements';

let dispatch!: (event: AuthEvent) => void;
let authState: AuthState;
function Probe(): null {
  const { auth, dispatch: appDispatch } = useAppState();
  useEffect(() => {
    dispatch = appDispatch;
    authState = auth;
  }, [appDispatch, auth]);
  return null;
}

const app = (): ReactElement => (
  <AppStateProvider>
    <ClerkBridge />
    <Probe />
  </AppStateProvider>
);

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

async function send(event: AuthEvent) {
  act(() => dispatch(event));
  await settle();
}

/** A null token alone can mean offline: the server's 401 is what ends a session. */
const serverRefuses = () =>
  jest.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response('{"error":"invalid token"}', { status: 401 }));
afterEach(() => jest.restoreAllMocks());

function expectAnswersKept() {
  const s = useOnboardingStore.getState();
  expect(s.goal).toBe('lose');
  expect(s.age).toBe(30);
  expect(s.last_step).toBe(SAVED_STEP);
}

beforeEach(() => {
  Object.assign(mockAuth, { isSignedIn: true, userId: 'user_test' });
  mockGetToken.mockReset().mockResolvedValue('token');
  mockSignOut.mockReset().mockImplementation(async () => {
    mockAuth.isSignedIn = false;
  });
  jest.mocked(showToast).mockClear();
  useOnboardingStore.getState().reset();
  useOnboardingStore.getState().setGoal('lose');
  useOnboardingStore.getState().setMeasurements({ age: 30 });
  useOnboardingStore.getState().setLastStep(SAVED_STEP);
});

test('a refresh failure keeps the answers and sends the user to sign in with the expired message', async () => {
  renderScreen(app());
  await settle();
  await send({ type: 'SIGNED_IN', hasCompletedOnboarding: false });
  mockGetToken.mockResolvedValue(null);
  serverRefuses();

  await send({ type: 'UNAUTHORIZED' });
  await settle();

  expectAnswersKept();
  expect(router.replace).toHaveBeenCalledWith(SIGN_IN);
  expect(showToast).toHaveBeenCalledWith({ message: en.onboarding.sessionExpired, tone: 'info' });
  expect(mockSignOut).toHaveBeenCalledTimes(1);
});

test('a session Clerk ends on its own keeps the answers, and they are still there after signing in again', async () => {
  const tree = renderScreen(app());
  await settle();

  mockAuth.isSignedIn = false;
  act(() => tree.update(app()));
  await settle();

  expectAnswersKept();
  expect(router.replace).toHaveBeenCalledWith(SIGN_IN);
  expect(showToast).toHaveBeenCalledWith({ message: en.onboarding.sessionExpired, tone: 'info' });

  mockAuth.isSignedIn = true;
  act(() => tree.update(app()));
  await settle();
  expectAnswersKept();
});

test('a session that refreshes is unchanged', async () => {
  renderScreen(app());
  await settle();
  await send({ type: 'SIGNED_IN', hasCompletedOnboarding: false });
  jest.mocked(router.replace).mockClear();

  await send({ type: 'UNAUTHORIZED' });

  expectAnswersKept();
  expect(router.replace).not.toHaveBeenCalled();
  expect(showToast).not.toHaveBeenCalled();
  expect(mockSignOut).not.toHaveBeenCalled();
});

test('a deliberate sign-out still clears the answers, with no expired message', async () => {
  const tree = renderScreen(app());
  await settle();

  await send({ type: 'SIGN_OUT' });
  act(() => tree.update(app()));
  await settle();

  expect(useOnboardingStore.getState().goal).toBeNull();
  expect(useOnboardingStore.getState().last_step).toBeNull();
  expect(showToast).not.toHaveBeenCalled();
});

async function clerkUser(tree: ReturnType<typeof renderScreen>, userId: string | null) {
  Object.assign(mockAuth, { isSignedIn: userId !== null, userId });
  act(() => tree.update(app()));
  await settle();
}

test('answers given signed in are kept through an expired session for the same account', async () => {
  const tree = renderScreen(app());
  await settle();
  await clerkUser(tree, null);
  await clerkUser(tree, 'user_test');
  expectAnswersKept();
  expect(useOnboardingStore.getState().account).toBe('user_test');
});

test('another account signing in after an expired session clears them', async () => {
  const tree = renderScreen(app());
  await settle();
  await clerkUser(tree, null);
  expectAnswersKept();
  await clerkUser(tree, 'user_other');
  expect(useOnboardingStore.getState()).toMatchObject({ goal: null, age: null, last_step: null, account: 'user_other' });
});

test('answers given signed out bind to the account that signs in next', async () => {
  Object.assign(mockAuth, { isSignedIn: false, userId: null });
  const tree = renderScreen(app());
  await settle();
  expect(useOnboardingStore.getState().account).toBeNull();
  await clerkUser(tree, 'user_test');
  expectAnswersKept();
  expect(useOnboardingStore.getState().account).toBe('user_test');
});

describe('a session check or refresh answered late', () => {
  const CHECKS: [name: string, event: AuthEvent][] = [
    ['silent check', { type: 'FOREGROUND_AFTER_IDLE' }],
    ['refresh', { type: 'UNAUTHORIZED' }],
  ];

  /** Hold the next token, and return what answers it. */
  function holdToken(): (token: string | null) => Promise<void> {
    let answer: (token: string | null) => void = () => undefined;
    mockGetToken.mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
    return async (token) => {
      answer(token);
      await settle();
    };
  }
  async function signIn(tree: ReturnType<typeof renderScreen>, userId: string) {
    await clerkUser(tree, userId);
    await send({ type: 'SIGNED_IN', hasCompletedOnboarding: true });
  }
  async function changeAccount(tree: ReturnType<typeof renderScreen>) {
    await clerkUser(tree, null);
    await signIn(tree, 'user_other');
    for (const spy of [mockSignOut, mockGetToken, jest.mocked(router.replace), jest.mocked(showToast)]) spy.mockClear();
  }
  function expectSessionKept() {
    expect(mockSignOut).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
    expect(showToast).not.toHaveBeenCalled();
  }

  test.each(CHECKS)('a failed %s of the old account leaves the new one signed in, and asks nothing of it', async (_name, event) => {
    const tree = renderScreen(app());
    await signIn(tree, 'user_test');
    const answerOld = holdToken();
    await send(event);
    await changeAccount(tree);
    await answerOld(null);
    expect(authState).toBe('signedIn');
    expect(mockGetToken).not.toHaveBeenCalled();
    expectSessionKept();
  });

  test('a failed refresh of the old account does not sign out the new one while it refreshes', async () => {
    const tree = renderScreen(app());
    await signIn(tree, 'user_test');
    const answerOld = holdToken();
    await send({ type: 'UNAUTHORIZED' });
    await changeAccount(tree);
    const answerNew = holdToken();
    await send({ type: 'UNAUTHORIZED' });
    await answerOld(null);
    expect(authState).toBe('expired');
    expectSessionKept();
    await answerNew('fake-token-b');
    expect(authState).toBe('signedIn');
    expectSessionKept();
  });

  test('a refresh of the old account that worked does not stand in for the new one\'s', async () => {
    const tree = renderScreen(app());
    await signIn(tree, 'user_test');
    const answerOld = holdToken();
    await send({ type: 'UNAUTHORIZED' });
    await changeAccount(tree);
    const answerNew = holdToken();
    await send({ type: 'UNAUTHORIZED' });
    await answerOld('fake-token-a');
    expect(authState).toBe('expired');
    mockGetToken.mockResolvedValue(null);
    serverRefuses();
    await answerNew(null);
    await settle();
    expect(authState).toBe('signedOut');
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });

  test.each(CHECKS)('a failed %s of the same account still signs it out', async (_name, event) => {
    const tree = renderScreen(app());
    await signIn(tree, 'user_test');
    const answer = holdToken();
    await send(event);
    mockGetToken.mockResolvedValue(null);
    serverRefuses();
    await answer(null);
    await settle();
    expect(authState).toBe('signedOut');
    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenCalledWith(SIGN_IN);
    expect(showToast).toHaveBeenCalledWith({ message: en.onboarding.sessionExpired, tone: 'info' });
  });

  test.each(CHECKS)('a %s of the same account that works keeps it signed in', async (_name, event) => {
    const tree = renderScreen(app());
    await signIn(tree, 'user_test');
    jest.mocked(router.replace).mockClear();
    const answer = holdToken();
    await send(event);
    await answer('fake-token-a');
    expect(authState).toBe('signedIn');
    expectSessionKept();
  });
});
