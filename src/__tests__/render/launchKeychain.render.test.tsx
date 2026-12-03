// A launch whose Keychain reads are slow or fail (PHASE4_ROWS.md row 31, item 3). EXECUTES
// the real root layout, token cache, ClerkBridge, launch gate, onboarding store and queue,
// with a fake clock. Clerk is a stand-in that loads as the real one does: it asks the cache
// for its token, sends nothing when the cache rejects, and then counts as signed out.
import type { PropsWithChildren, ReactElement } from 'react';
import type { ReactTestRenderer } from 'react-test-renderer';

const CLERK_JWT = '__clerk_client_jwt';
const ANSWERS = 'lume.onboarding';
const FLAG = 'lume.hasCompletedOnboarding';
const QUEUE = 'lume.offline.queue';
const FEEDBACK = 'lume.feedbackPrompt';
const STORED: Record<string, string> = {
  [CLERK_JWT]: 'client-token',
  [ANSWERS]: JSON.stringify({ state: { goal: 'lose', age: 30, last_step: '/onboarding/measurements', completed: false }, version: 0 }),
  [QUEUE]: JSON.stringify([{ id: 'w1', idempotencyKey: 'k1', account: 'user_1', path: '/api/food/logs', body: { name: 'Oats' }, createdAt: 1 }]),
  [FEEDBACK]: JSON.stringify({ sessionCount: 3, enabled: true, lastPromptAt: null, lastPromptByFeature: {}, dontAskAgain: [] }),
};

const mockKeychain = new Map<string, string>();
const mockWrites: string[] = [];
// Keys missing here answer at once; the others wait for this long, or fail.
const mockSlow = new Map<string, number>();
let mockLocked = new Set<string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => {
    if (mockLocked.has(key)) throw new Error('keychain locked');
    const ms = mockSlow.get(key);
    if (ms !== undefined) await new Promise((r) => setTimeout(r, ms));
    return mockKeychain.get(key) ?? null;
  },
  setItemAsync: async (key: string, value: string) => {
    mockWrites.push(key);
    mockKeychain.set(key, value);
  },
  deleteItemAsync: async (key: string) => {
    mockWrites.push(key);
    mockKeychain.delete(key);
  },
}));

type MockCache = { getToken: (key: string) => Promise<string | null>; saveToken: (key: string, token: string) => Promise<void> };
const mockServer = { hasSession: true, signInDuringAnswer: false, sent: [] as string[], activated: [] as string[] };
jest.mock('@clerk/clerk-expo', () => {
  const { useEffect, useSyncExternalStore } = jest.requireActual<typeof import('react')>('react');
  let tokenCache: MockCache;
  let isLoaded = false;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());
  const askClient = async () => {
    const token = await tokenCache.getToken('__clerk_client_jwt');
    mockServer.sent.push(token ?? '');
    if (mockServer.signInDuringAnswer) clerk.session = 'sess_2';
    if (token && mockServer.hasSession) clerk.client.lastActiveSessionId = 'sess_1';
    await tokenCache.saveToken('__clerk_client_jwt', token ?? 'new-device-token');
  };
  const clerk = {
    client: { lastActiveSessionId: null as string | null, reload: askClient },
    session: null as string | null,
    setActive: async ({ session }: { session: string }) => {
      mockServer.activated.push(session);
      clerk.session = session;
      emit();
    },
  };
  const load = async () => {
    await askClient().catch(() => undefined);
    clerk.session = clerk.client.lastActiveSessionId;
    isLoaded = true;
    emit();
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => void listeners.delete(l);
  };
  const signOut = async () => undefined;
  const getToken = async () => (clerk.session ? 'jwt' : null);
  return {
    getClerkInstance: () => clerk,
    ClerkProvider: ({ tokenCache: cache, children }: PropsWithChildren<{ tokenCache: MockCache }>) => {
      useEffect(() => {
        tokenCache = cache;
        void load();
      }, [cache]);
      return children;
    },
    ClerkLoaded: ({ children }: PropsWithChildren) => (useSyncExternalStore(subscribe, () => isLoaded) ? children : null),
    useAuth: () => {
      const session = useSyncExternalStore(subscribe, () => clerk.session);
      return { isLoaded, isSignedIn: session !== null, userId: session && 'user_1', getToken, signOut };
    },
  };
});

const mockReplace = jest.fn();
jest.mock('expo-router', () => {
  const { Text: MockText } = jest.requireActual<typeof import('react-native')>('react-native');
  const Gate = () => {
    const { default: Index } = jest.requireActual<{ default: () => ReactElement }>('@/app/index');
    return <Index />;
  };
  return {
    router: { push: jest.fn(), replace: (href: string) => mockReplace(href), back: jest.fn(), canGoBack: () => true },
    Redirect: ({ href }: { href: string }) => <MockText>{`redirect:${href}`}</MockText>,
    Stack: Object.assign(Gate, { Screen: () => null }),
    useLocalSearchParams: () => ({}),
    usePathname: () => '/',
  };
});
jest.mock('react-native-gesture-handler', () => ({ GestureHandlerRootView: jest.requireActual('react-native').View }));
// The real provider waits for insets from a native view.
jest.mock('react-native-safe-area-context', () => {
  const actual = jest.requireActual<typeof import('react-native-safe-area-context')>('react-native-safe-area-context');
  const metrics = { frame: { x: 0, y: 0, width: 393, height: 852 }, insets: { top: 59, left: 0, right: 0, bottom: 34 } };
  return {
    ...actual,
    SafeAreaProvider: ({ children }: PropsWithChildren) => (
      <actual.SafeAreaProvider initialMetrics={metrics}>{children}</actual.SafeAreaProvider>
    ),
  };
});
jest.mock('expo-font', () => ({ useFonts: () => [true] }));
jest.mock('@/lib/crashReporting', () => ({ initCrashReporting: () => undefined }));
jest.mock('@/lib/notifications/daily', () => ({ startDailySchedule: () => () => undefined }));
jest.mock('@/lib/notifications/pushToken', () => ({ restorePushToken: async () => undefined, removePushToken: async () => undefined }));
jest.mock('@/lib/billing/purchases', () => ({ configurePurchases: () => undefined, onAuthUserChanged: async () => undefined }));
jest.mock('@/lib/config/requiredEnv', () => ({ configurationErrors: () => [] }));
jest.mock('@/debug/DebugOverlay', () => ({ DebugOverlay: () => null }));
jest.mock('@/lib/auth/clerkEnv', () => ({ ...jest.requireActual('@/lib/auth/clerkEnv'), isClerkEnabled: () => true }));

let tree: ReactTestRenderer;
let close: () => void;
let wait: (ms: number) => Promise<void>;

/** Open the app as a new process: fresh modules, the same Keychain. */
async function launch(): Promise<void> {
  jest.resetModules();
  /* eslint-disable @typescript-eslint/no-require-imports -- loaded after resetModules for a fresh launch */
  const helpers = require('./helpers') as typeof import('./helpers');
  const { default: RootLayout } = require('@/app/_layout') as { default: () => ReactElement };
  /* eslint-enable @typescript-eslint/no-require-imports */
  // After the modules: Expo installs its own fetch as they load.
  globalThis.fetch = (async (url) => {
    const data = new URL(String(url)).pathname === '/api/onboarding' ? { completed: true } : null;
    return new Response(JSON.stringify({ data, error: null }));
  }) as typeof globalThis.fetch;
  wait = (ms) => helpers.act(async () => void (await jest.advanceTimersByTimeAsync(ms)));
  close = helpers.unmountAll;
  tree = helpers.renderScreen(<RootLayout />);
  await wait(0);
}

const destination = (): string | undefined => JSON.stringify(tree.toJSON()).match(/redirect:([^"]*)/)?.[1];
const writesTo = (keys: string[]) => mockWrites.filter((key) => keys.includes(key));

beforeEach(() => {
  jest.useFakeTimers();
  mockReplace.mockClear();
  mockKeychain.clear();
  for (const [key, value] of Object.entries(STORED)) mockKeychain.set(key, value);
  mockWrites.length = 0;
  mockSlow.clear();
  mockLocked = new Set();
  Object.assign(mockServer, { hasSession: true, signInDuringAnswer: false, sent: [], activated: [] });
  for (const method of ['warn', 'error'] as const) jest.spyOn(console, method).mockImplementation(() => undefined);
});
afterEach(() => {
  close();
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('the session token', () => {
  test('read in time opens the tabs, with no second routing', async () => {
    mockSlow.set(CLERK_JWT, 999);
    await launch();
    await wait(998);
    expect(destination()).toBeUndefined();
    await wait(1);
    expect(destination()).toBe('/(tabs)');
    expect(mockServer.sent).toEqual(['client-token']);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  test('read too slowly starts signed out at one second, and the late answer restores the session', async () => {
    mockSlow.set(CLERK_JWT, 5_000);
    await launch();
    await wait(999);
    expect(destination()).toBeUndefined();
    await wait(1);
    expect(destination()).toMatch(/^\/onboarding/);
    await wait(3_999);
    expect(mockServer.sent).toEqual([]);
    expect(writesTo([CLERK_JWT])).toEqual([]);
    await wait(1);
    expect(mockServer.sent).toEqual(['client-token']);
    expect(mockReplace.mock.calls).toEqual([['/']]);
    expect(destination()).toBe('/(tabs)');
    expect(mockKeychain.get(CLERK_JWT)).toBe('client-token');
  });

  test('that cannot be read starts signed out and is restored once the Keychain answers', async () => {
    mockLocked.add(CLERK_JWT);
    await launch();
    await wait(1_000);
    expect(destination()).toMatch(/^\/onboarding/);
    await wait(9_000);
    expect(mockServer.sent).toEqual([]);
    expect(writesTo([CLERK_JWT])).toEqual([]);
    expect(mockKeychain.get(CLERK_JWT)).toBe('client-token');
    mockLocked.clear();
    await wait(10_000);
    expect(mockServer.sent).toEqual(['client-token']);
    expect(mockReplace.mock.calls).toEqual([['/']]);
    expect(destination()).toBe('/(tabs)');
  });

  test('found late to be missing leaves the launch signed out, and Clerk is not asked', async () => {
    mockKeychain.delete(CLERK_JWT);
    mockSlow.set(CLERK_JWT, 5_000);
    await launch();
    mockSlow.clear(); // any read after the first answers at once
    await wait(6_000);
    expect(destination()).toMatch(/^\/onboarding/);
    expect(mockServer.sent).toEqual([]);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  test('found late whose session is over leaves the launch signed out', async () => {
    mockServer.hasSession = false;
    mockSlow.set(CLERK_JWT, 5_000);
    await launch();
    await wait(6_000);
    expect(mockServer.sent).toEqual(['client-token']);
    expect(mockServer.activated).toEqual([]);
    expect(destination()).toMatch(/^\/onboarding/);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  test('found late does not replace a sign in made while the server was asked', async () => {
    mockServer.signInDuringAnswer = true;
    mockSlow.set(CLERK_JWT, 5_000);
    await launch();
    await wait(6_000);
    expect(mockServer.sent).toEqual(['client-token']);
    expect(mockServer.activated).toEqual([]);
    expect(mockReplace).not.toHaveBeenCalled();
  });
});

test.each(['slow', 'failed'])('when every read is %s, nothing stored is written or deleted', async (how) => {
  for (const key of [...Object.keys(STORED), FLAG]) {
    if (how === 'slow') mockSlow.set(key, 60_000);
    else mockLocked.add(key);
  }
  await launch();
  await wait(2_000); // the token's limit, then the answers'
  expect(destination()).toBe('/onboarding');
  await wait(20_000);
  expect(writesTo(Object.keys(STORED))).toEqual([]);
  for (const [key, value] of Object.entries(STORED)) expect(mockKeychain.get(key)).toBe(value);
});

describe('signed in, other reads the launch waits for', () => {
  test.each([
    ['answers', [ANSWERS]],
    ['completed flag', [FLAG]],
    ['answers and flag', [ANSWERS, FLAG]],
  ])('a slow read of the %s is left behind and the server decides', async (_label, keys) => {
    for (const key of keys) mockSlow.set(key, 60_000);
    await launch();
    await wait(2_000);
    expect(destination()).toBe('/(tabs)');
  });

  test('slow answers are kept, and joined with the next one saved', async () => {
    mockSlow.set(ANSWERS, 5_000);
    await launch();
    await wait(2_000);
    const { useOnboardingStore } = jest.requireActual<typeof import('@/lib/stores/onboarding')>('@/lib/stores/onboarding');
    useOnboardingStore.getState().setGoal('muscle');
    await wait(6_000);
    expect(JSON.parse(mockKeychain.get(ANSWERS) ?? 'null').state).toMatchObject({ goal: 'muscle', age: 30 });
  });
});
