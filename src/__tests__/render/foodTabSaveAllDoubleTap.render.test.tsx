// Food tab "Save all items" (src/app/(tabs)/food.tsx): a quick second tap, before the
// review card leaves, used to save the reviewed scan again, so it was sent and logged twice.
// Same harness as scanConfirm.limits.render.test.tsx.
import type { ReactElement } from 'react';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodLogScreen from '@/app/(tabs)/food';
import { track } from '@/lib/analytics';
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
jest.mock('@/lib/analytics', () => ({ ...jest.requireActual('@/lib/analytics'), track: jest.fn() }));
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

test('two quick taps on Save all save the reviewed scan once', async () => {
  await act(async () => {
    const id = useFoodStore
      .getState()
      .logMeal('Lunch', { name: 'Pasta', quantityG: 200, calories: 300, protein: 10, carbs: 30, fat: 4 }, 'photo', false, DAY);
    useFoodStore.getState().updateScannedItem(id, { status: 'ready', scanSessionId: 's1', estimatedWeightG: 100 });
  });
  const saveAll = saveButtons()[0].props.onPress as () => void;
  act(() => {
    saveAll();
    saveAll();
  });
  await pass();

  // Was 2: the second tap confirmed the same scan again.
  expect(server.posts.filter((p) => p.path === '/api/scan/confirm')).toHaveLength(1);
});

test('two quick taps on Discard report the discarded scan once', async () => {
  await act(async () => {
    const id = useFoodStore
      .getState()
      .logMeal('Lunch', { name: 'Pasta', quantityG: 200, calories: 300, protein: 10, carbs: 30, fat: 4 }, 'photo', false, DAY);
    useFoodStore.getState().updateScannedItem(id, { status: 'ready', scanSessionId: 's1', estimatedWeightG: 100 });
  });
  const discard = findAll(tree, (p) => p.title === en.gymSession.discard && typeof p.onPress === 'function')[0].props.onPress as () => void;
  act(() => {
    discard();
    discard();
  });
  await pass();

  // Was 2: the second tap, on a row already gone, was counted as another discard.
  expect(jest.mocked(track).mock.calls.filter(([name]) => name === 'scan_discarded')).toHaveLength(1);
});
