// Food tab "Save all items" (src/app/(tabs)/food.tsx): a scan over the server's
// per-entry bound at its chosen weight is never saved or queued, and says why; one
// exactly at the bound saves as before. Same harness as scanConfirmExpired.render.test.tsx.
import type { ReactElement } from 'react';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodLogScreen from '@/app/(tabs)/food';
import { useToastStore } from '@/components/display/toastStore';
import { AppStateProvider } from '@/lib/auth/appState';
import { ClerkBridge } from '@/lib/auth/ClerkBridge';
import { useFoodStore } from '@/lib/data/foodStore';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests, pendingCount } from '@/lib/offline/queue';
import { installFoodServer, PAST_DEADLINE_MS, type FoodServer } from './foodServerMock';
import { act, findAll, renderScreen } from './helpers';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

jest.mock('@/lib/billing/purchases', () => ({
  ...jest.requireActual('@/lib/billing/purchases'),
  onAuthUserChanged: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonList: () => null,
}));

const mockAuth = { isLoaded: true, isSignedIn: true, userId: 'user_a' };
const mockGetToken = jest.fn(async () => mockAuth.userId);
jest.mock('@clerk/clerk-expo', () => ({
  useAuth: () => ({ ...mockAuth, getToken: mockGetToken, signOut: jest.fn() }),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const DAY = '2026-11-30';

let server: FoodServer;
let tree: ReturnType<typeof renderScreen>;
const app = (): ReactElement => (
  <SafeAreaProvider initialMetrics={METRICS}>
    <AppStateProvider>
      <ClerkBridge />
      <FoodLogScreen />
    </AppStateProvider>
  </SafeAreaProvider>
);
const pass = (ms = 0) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));
const saveButtons = () => findAll(tree, (p) => p.title === en.scanCards.saveAll && typeof p.onPress === 'function');

/** A reviewed scan estimated at 100 g, chosen at 200 g, so its macros double at save. */
async function reviewScan(caloriesAtEstimate: number) {
  await act(async () => {
    const id = useFoodStore
      .getState()
      .logMeal('Lunch', { name: 'Pasta', quantityG: 200, calories: caloriesAtEstimate, protein: 10, carbs: 30, fat: 4 }, 'photo', false, DAY);
    useFoodStore.getState().updateScannedItem(id, { status: 'ready', scanSessionId: 's1', estimatedWeightG: 100 });
  });
  act(() => (saveButtons()[0].props.onPress as () => void)());
  await pass();
}

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 9, 0) });
  await __resetForTests();
  useFoodStore.getState().reset();
  useToastStore.getState().dismiss();
  server = installFoodServer();
  tree = renderScreen(app());
  await pass();
});
afterEach(async () => {
  await pass(PAST_DEADLINE_MS);
  jest.useRealTimers();
});

test('a scan over the bound is not saved or queued, stays under review, and says why', async () => {
  await reviewScan(10001);
  expect([server.posts, pendingCount()]).toEqual([[], 0]);
  expect(saveButtons().length).toBeGreaterThan(0);
  expect(useToastStore.getState().current).toMatchObject({ message: en.labelScan.amountTooLarge, tone: 'error' });
});

test('a scan exactly at the bound saves as before', async () => {
  await reviewScan(10000);
  expect(server.posts).toEqual([
    expect.objectContaining({ path: '/api/scan/confirm', body: expect.objectContaining({ calories: 20000, quantity: 200 }) }),
  ]);
});
