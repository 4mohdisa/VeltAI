// PHASE4_ROWS.md row 31: ClerkBridge tells the offline queue who is signed in, so a save
// left unsent by a session that ended is sent when the same user is back, and never by
// another. A deleted account leaves none. Real AppStateProvider, ClerkBridge and queue;
// fetch is mocked (foodServerMock.ts).
import { useEffect, type ReactElement } from 'react';

import { AppStateProvider, useAppState } from '@/lib/auth/appState';
import { ClerkBridge } from '@/lib/auth/ClerkBridge';
import type { AuthEvent } from '@/lib/auth/machine';
import { __resetForTests, enqueue, pendingCount } from '@/lib/offline/queue';
import { installFoodServer, type FoodServer } from './foodServerMock';
import { act, renderScreen } from './helpers';

jest.mock('@/lib/billing/purchases', () => ({
  onAuthUserChanged: jest.fn().mockResolvedValue(undefined),
}));

const mockAuth = { isLoaded: true, isSignedIn: true, userId: 'user_a' as string | null };
const mockGetToken = jest.fn(async () => mockAuth.userId);
const mockSignOut = jest.fn(async () => undefined);
jest.mock('@clerk/clerk-expo', () => ({
  useAuth: () => ({ ...mockAuth, getToken: mockGetToken, signOut: mockSignOut }),
}));

let server: FoodServer;
let dispatch!: (event: AuthEvent) => void;
function Probe(): null {
  const { dispatch: appDispatch } = useAppState();
  useEffect(() => {
    dispatch = appDispatch;
  }, [appDispatch]);
  return null;
}
const app = (): ReactElement => (
  <AppStateProvider>
    <ClerkBridge />
    <Probe />
  </AppStateProvider>
);
let tree: ReturnType<typeof renderScreen>;

const settle = () => act(async () => void (await new Promise((r) => setImmediate(r))));
async function clerkUser(userId: string | null) {
  Object.assign(mockAuth, { isSignedIn: userId !== null, userId });
  act(() => tree.update(app()));
  await settle();
}

beforeEach(async () => {
  await __resetForTests();
  server = installFoodServer();
  Object.assign(mockAuth, { isSignedIn: true, userId: 'user_a' });
  tree = renderScreen(app());
  await settle();
  await act(async () => void (await enqueue('/api/food/logs', { food_name: 'Queued' })));
});

test('a save left by a session that ended is sent once the same user is back', async () => {
  await clerkUser(null);
  expect([pendingCount(), server.posts]).toEqual([0, []]);
  await clerkUser('user_a');
  expect(server.posts.map((p) => p.body)).toEqual([{ food_name: 'Queued' }]);
  expect(pendingCount()).toBe(0);
});

test('another user never sends it', async () => {
  await clerkUser(null);
  await clerkUser('user_b');
  await clerkUser(null);
  await clerkUser('user_a');
  expect([pendingCount(), server.posts]).toEqual([0, []]);
});

test('a deleted account leaves nothing to send', async () => {
  act(() => dispatch({ type: 'ACCOUNT_DELETED' }));
  await clerkUser(null);
  await clerkUser('user_a');
  expect([pendingCount(), server.posts]).toEqual([0, []]);
});
