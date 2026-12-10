// A link that launches the app (PHASE4_ROWS.md row 31). EXECUTES the real Expo Router,
// launch gate, +native-intent and AppStateProvider: the gate resolves the auth machine
// before any other screen renders, whatever the link names. The other screens are stubs;
// Clerk and the API client are mocked.
import { useEffect } from 'react';
import { Text } from 'react-native';
import { ExpoRoot, Slot, Stack } from 'expo-router';
import { storeRef } from 'expo-router/build/global-state/store';
import { inMemoryContext } from 'expo-router/build/testing-library/context-stubs';

import * as nativeIntent from '@/app/+native-intent';
import Index from '@/app/index';
import { useAppState } from '@/lib/auth/appState';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { setHasCompletedOnboarding } from '@/lib/storage/secureStore';
import { act, allText, renderScreen } from './helpers';

jest.mock('expo-router', () => jest.requireActual('expo-router'));
let mockLink: string | null = null;
let mockOpenLink: (event: { url: string }) => void = () => undefined;
jest.mock('expo-linking', () => ({
  ...jest.requireActual('expo-linking'),
  createURL: (path: string) => `lume://${path}`,
  getLinkingURL: () => mockLink,
  addEventListener: (_event: string, listener: typeof mockOpenLink) => {
    mockOpenLink = listener;
    return { remove: () => undefined };
  },
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({ SkeletonList: () => null }));
jest.mock('@/lib/auth/clerkEnv', () => ({ isClerkEnabled: () => true }));
let mockSignedIn = true;
jest.mock('@clerk/clerk-expo', () => ({ useAuth: () => ({ isSignedIn: mockSignedIn }) }));
const mockGet = jest.fn();
jest.mock('@/lib/api', () => ({ api: { onboarding: { get: () => mockGet() } } }));

const ROOT_URL = 'lume:///';

/** Each stub screen that rendered, with the machine's state at that moment. */
let seen: string[] = [];
const stub = (name: string) =>
  function Screen() {
    const { auth } = useAppState();
    useEffect(() => {
      seen.push(`${name} ${auth}`);
    }, [auth]);
    return <Text>{name}</Text>;
  };
const routes = inMemoryContext({
  _layout: () => <Stack screenOptions={{ headerShown: false }} />,
  index: Index,
  '+native-intent': nativeIntent,
  '(tabs)/_layout': () => <Slot />,
  '(tabs)/index': stub('summary'),
  '(tabs)/food': stub('food'),
  'profile/account': stub('account'),
  'onboarding/index': stub('welcome'),
  'onboarding/paywall': stub('paywall'),
  'onboarding/done': stub('done'),
});

const settle = () =>
  act(async () => {
    for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r));
  });
async function launch(link: string) {
  mockLink = link;
  const tree = renderScreen(<ExpoRoot context={routes} />);
  await settle();
  return tree;
}

beforeEach(async () => {
  // A launch starts with no route; the router would otherwise keep the last test's.
  storeRef.current = {} as typeof storeRef.current;
  seen = [];
  mockSignedIn = true;
  mockGet.mockReset().mockResolvedValue({ completed: true });
  useOnboardingStore.getState().reset();
  await setHasCompletedOnboarding(false);
});

describe.each(['lume://profile/account', 'lume://food', 'lume://onboarding/paywall', 'lume://integrations/strava/success'])(
  'launched by %s',
  (link) => {
    test('no screen renders until the gate has its answer', async () => {
      let answer: (onboarding: { completed: boolean }) => void = () => undefined;
      mockGet.mockReturnValue(new Promise((resolve) => (answer = resolve)));
      await launch(link);
      expect(mockGet).toHaveBeenCalledTimes(1);
      expect(seen).toEqual([]);

      answer({ completed: true });
      await settle();
      expect(seen).toEqual(['summary signedIn']);
    });

    test('signed out, onboarding opens', async () => {
      mockSignedIn = false;
      await launch(link);
      expect(seen).toEqual(['welcome signedOut']);
    });
  },
);

test('a launch with no link still goes through the gate', async () => {
  await launch(ROOT_URL);
  expect(seen).toEqual(['summary signedIn']);
});

test('a link to the running app opens its screen', async () => {
  const tree = await launch(ROOT_URL);
  await act(async () => mockOpenLink({ url: 'lume://profile/account' }));
  await settle();
  expect(seen).toEqual(['summary signedIn', 'account signedIn']);
  expect(allText(tree)).toContain('account');
});

// The resume rules hold for a link into the running app too: Done is never a landing
// place, and the paywall needs an account to sell to.
test.each([
  [true, 'lume://onboarding/done', 'done'],
  [false, 'lume://onboarding/done', 'done'],
  [false, 'lume://onboarding/paywall', 'paywall'],
])('signed in: %s, a link to the running app at %s does not open it', async (signedIn, url, screen) => {
  mockSignedIn = signedIn;
  await launch(ROOT_URL);
  await act(async () => mockOpenLink({ url }));
  await settle();
  expect(seen.some((s) => s.startsWith(screen))).toBe(false);
});
