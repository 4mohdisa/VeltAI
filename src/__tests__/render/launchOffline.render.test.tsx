// A launch with no network (PHASE4_ROWS.md row 31). EXECUTES the real root layout, Clerk
// provider and library, ClerkBridge and launch gate. The device signs in online, the app
// is closed, and it is opened again with every request failing. The Keychain, which both
// launches share, the navigator and fetch are stand-ins.
import type { PropsWithChildren, ReactElement } from 'react';
import type { ReactTestRenderer } from 'react-test-renderer';

const mockKeychain = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockKeychain.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void mockKeychain.set(key, value),
  deleteItemAsync: async (key: string) => void mockKeychain.delete(key),
}));
jest.mock('expo-router', () => {
  const { Text: MockText } = jest.requireActual<typeof import('react-native')>('react-native');
  const Gate = () => {
    const { default: Index } = jest.requireActual<{ default: () => ReactElement }>('@/app/index');
    return <Index />;
  };
  return {
    router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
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
jest.mock('@/lib/feedback/promptStore', () => ({ recordLaunch: async () => undefined }));
jest.mock('@/lib/crashReporting', () => ({ initCrashReporting: () => undefined }));
jest.mock('@/lib/notifications/daily', () => ({ startDailySchedule: () => () => undefined }));
jest.mock('@/lib/notifications/pushToken', () => ({ restorePushToken: async () => undefined, removePushToken: async () => undefined }));
jest.mock('@/lib/billing/purchases', () => ({ configurePurchases: () => undefined, onAuthUserChanged: async () => undefined }));
jest.mock('@/lib/config/requiredEnv', () => ({ configurationErrors: () => [] }));
jest.mock('@/debug/DebugOverlay', () => ({ DebugOverlay: () => null }));
jest.mock('@/lib/auth/clerkEnv', () => ({
  ...jest.requireActual('@/lib/auth/clerkEnv'),
  CLERK_PUBLISHABLE_KEY: `pk_test_${Buffer.from('lume.clerk.accounts.dev$').toString('base64')}`,
  isClerkEnabled: () => true,
}));

// Clerk opens channels between browser tabs as it loads, which would keep Jest alive.
Reflect.deleteProperty(globalThis, 'BroadcastChannel');
Reflect.deleteProperty(globalThis, 'MessageChannel');

// Longer than Clerk keeps retrying its first requests.
const GIVES_UP_MS = 60_000;
const SESSION_TOKEN_S = 60;

const segment = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
function sessionToken(): string {
  const iat = Math.floor(Date.now() / 1000);
  return `${segment({ alg: 'RS256' })}.${segment({ sid: 'sess_1', sub: 'user_1', iat, exp: iat + SESSION_TOKEN_S })}.c2ln`;
}
const session = () => ({
  object: 'session',
  id: 'sess_1',
  status: 'active',
  expire_at: Date.now() + 1e9,
  abandon_at: Date.now() + 1e9,
  last_active_at: Date.now(),
  user: { object: 'user', id: 'user_1', email_addresses: [], phone_numbers: [], web3_wallets: [], external_accounts: [], passkeys: [] },
  public_user_data: {},
  last_active_token: { object: 'token', jwt: sessionToken() },
});
const ENVIRONMENT = {
  auth_config: { single_session_mode: true },
  display_config: {},
  user_settings: { attributes: {}, social: {}, sign_up: {}, sign_in: { second_factor: {} }, enterprise_sso: {} },
  organization_settings: {},
};

async function online(url: string): Promise<Response> {
  const { pathname } = new URL(url);
  const answer = (body: unknown) => new Response(JSON.stringify(body), { headers: { authorization: 'client-token' } });
  if (pathname === '/v1/environment') return answer({ response: ENVIRONMENT });
  if (pathname === '/v1/client') {
    return answer({ response: { object: 'client', id: 'client_1', sessions: [session()], last_active_session_id: 'sess_1' } });
  }
  if (pathname.endsWith('/tokens')) return answer({ object: 'token', jwt: sessionToken() });
  if (pathname === '/api/onboarding') return answer({ data: { completed: true }, error: null });
  return answer({ response: null, data: null, error: null });
}
async function offline(): Promise<Response> {
  throw new TypeError('Network request failed');
}

type App = { tree: ReactTestRenderer; close: () => void; wait: (ms: number) => Promise<void> };

/** Open the app as a new process: fresh modules, the same Keychain. */
async function launch(fetch: (url: string) => Promise<Response>): Promise<App> {
  jest.resetModules();
  /* eslint-disable @typescript-eslint/no-require-imports -- loaded after resetModules for a fresh launch */
  const helpers = require('./helpers') as typeof import('./helpers');
  const { default: RootLayout } = require('@/app/_layout') as { default: () => ReactElement };
  /* eslint-enable @typescript-eslint/no-require-imports */
  // After the modules: Expo installs its own fetch as they load.
  globalThis.fetch = (async (url) => fetch(String(url))) as typeof globalThis.fetch;
  const wait = (ms: number) => helpers.act(async () => void (await jest.advanceTimersByTimeAsync(ms)));
  const tree = helpers.renderScreen(<RootLayout />);
  await wait(1_000);
  return { tree, close: helpers.unmountAll, wait };
}

const destination = ({ tree }: App): string | undefined =>
  JSON.stringify(tree.toJSON()).match(/redirect:([^"]*)/)?.[1];

let app: App;
beforeEach(() => {
  jest.useFakeTimers();
  mockKeychain.clear();
  for (const method of ['warn', 'error'] as const) jest.spyOn(console, method).mockImplementation(() => undefined);
});
afterEach(() => {
  app.close();
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('online, a signed in user opens the tabs', async () => {
  app = await launch(online);
  expect(destination(app)).toBe('/(tabs)');
});

// Known bug (PHASE4_ROWS.md, row 31): Clerk gives up after about 37 seconds and reports itself
// loaded and signed out. Drop `.failing` with the fix.
test.failing('a signed in user with no network is not sent to sign in', async () => {
  app = await launch(online);
  expect(destination(app)).toBe('/(tabs)');
  app.close();

  app = await launch(offline);
  await app.wait(GIVES_UP_MS);
  expect(destination(app)).toBe('/(tabs)');
});
