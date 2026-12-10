// PHASE4_ROWS.md row 31: "Save all items" on the Food tab shows a scan as saved only when
// the server took its confirm, or it is queued for the account that saved it. Real Food
// tab, AppStateProvider, ClerkBridge, mutations and queue; Clerk is mocked, the clock is
// fake and fetch is mocked (foodServerMock.ts).
import { useEffect, type ReactElement } from 'react';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodLogScreen from '@/app/(tabs)/food';
import { useToastStore } from '@/components/display/toastStore';
import type { FoodLog, ScanConfirmInput } from '@/lib/api';
import { AppStateProvider, useAppState } from '@/lib/auth/appState';
import { ClerkBridge } from '@/lib/auth/ClerkBridge';
import type { AuthEvent } from '@/lib/auth/machine';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { deleteFoodItem, editFoodItem } from '@/lib/data/mutations';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests, flush, pendingCount } from '@/lib/offline/queue';
import { getItem } from '@/lib/storage/secureStore';
import { answerOnce, installFoodServer, PAST_DEADLINE_MS, type FoodServer } from './foodServerMock';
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

const mockAuth = { isLoaded: true, isSignedIn: true, userId: 'user_a' as string | null };
const mockGetToken = jest.fn(async () => mockAuth.userId);
const mockSignOut = jest.fn(async () => undefined);
jest.mock('@clerk/clerk-expo', () => ({
  useAuth: () => ({ ...mockAuth, getToken: mockGetToken, signOut: mockSignOut }),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const DAY = '2026-11-30';
type Stored = { account: string; path: string; body: ScanConfirmInput };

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
  <SafeAreaProvider initialMetrics={METRICS}>
    <AppStateProvider>
      <ClerkBridge />
      <Probe />
      <FoodLogScreen />
    </AppStateProvider>
  </SafeAreaProvider>
);
let tree: ReturnType<typeof renderScreen>;

const fetchMock = () => globalThis.fetch as unknown as jest.Mock;
const pass = (ms = 0) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));
const stored = async () => JSON.parse((await getItem('lume.offline.queue')) ?? '[]') as Stored[];
const saveButtons = () => findAll(tree, (p) => p.title === en.scanCards.saveAll && typeof p.onPress === 'function');
const underReview = () => saveButtons().length > 0;
const scanned = () => (useFoodStore.getState().byDate[DAY] ?? []).flatMap((m) => m.items).filter((it) => it.name === 'Pasta');
const toast = () => useToastStore.getState().current?.message;

/** Save while the server answers every write with a 401, or the first with `status`. */
async function saveAllRefused(status: number) {
  if (status === 401) server.mode = 'expired';
  else answerOnce(status);
  await saveAll();
  server.mode = 'ok';
  server.posts.length = 0;
}
async function saveAll() {
  act(() => (saveButtons()[0].props.onPress as () => void)());
  await pass();
}
async function clerkUser(userId: string | null) {
  Object.assign(mockAuth, { isSignedIn: userId !== null, userId });
  act(() => tree.update(app()));
  await pass();
}
/** Save with the confirm on the wire, sign out, and answer it. */
async function saveThenSignOut(next: string | null, status: number) {
  let answer: (reply: unknown) => void = () => undefined;
  fetchMock().mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
  await saveAll();
  act(() => dispatch({ type: 'SESSION_ENDED' }));
  await clerkUser(null);
  if (next) await clerkUser(next);
  answer({ ok: false, status, json: async () => ({ data: null, error: 'failed' }) });
  await pass();
}

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 9, 0) });
  await __resetForTests();
  useFoodStore.getState().reset();
  useToastStore.getState().dismiss();
  server = installFoodServer();
  Object.assign(mockAuth, { isSignedIn: true, userId: 'user_a' });
  tree = renderScreen(app());
  await pass();
  await act(async () => {
    const id = useFoodStore
      .getState()
      .logMeal('Lunch', { name: 'Pasta', quantityG: 150, calories: 200, protein: 10, carbs: 30, fat: 4 }, 'photo', false, DAY);
    useFoodStore.getState().updateScannedItem(id, { status: 'ready', scanSessionId: 's1', estimatedWeightG: 100 });
  });
  expect(underReview()).toBe(true);
});
afterEach(async () => {
  await pass(PAST_DEADLINE_MS);
  jest.useRealTimers();
});

test('an accepted confirm shows the scan as saved', async () => {
  await saveAll();
  expect(underReview()).toBe(false);
  expect(scanned()).toEqual([expect.objectContaining({ status: 'confirmed', calories: 300 })]);
  expect(await stored()).toEqual([]);
});

test.each([401, 500, 503])('a %i queues it for the account that saved it, and shows it as saved', async (status) => {
  await saveAllRefused(status);
  expect(await stored()).toEqual([expect.objectContaining({ account: 'user_a', path: '/api/scan/confirm' })]);
  expect(underReview()).toBe(false);
  expect(scanned()).toEqual([expect.objectContaining({ status: 'confirmed' })]);
  expect(toast()).toBe(status === 401 ? en.onboarding.sessionExpired : undefined);

  await act(async () => void (await flush()));
  expect(server.posts.map((p) => p.path)).toEqual(['/api/scan/confirm']);
  expect(await stored()).toEqual([]);
});

test.each([400, 403, 409, 422])('a %i is not kept, and puts the scan back under review', async (status) => {
  answerOnce(status);
  await saveAll();
  expect([await stored(), pendingCount()]).toEqual([[], 0]);
  expect(underReview()).toBe(true);
  expect(scanned()).toEqual([expect.objectContaining({ status: 'ready', queueKey: undefined })]);
  expect(toast()).toBe(en.preferences.food.saveFailed);
});

test('saving it again after a refusal sends the same macros', async () => {
  answerOnce(422);
  await saveAll();
  await saveAll();
  expect(server.posts.map((p) => p.body)).toEqual([expect.objectContaining({ quantity: 150, calories: 300, protein: 15 })]);
  expect(underReview()).toBe(false);
});

test('a card read from the server can still be edited there after a refusal', async () => {
  const id = '12121212-1212-4212-8212-000000000001';
  server.rows = [
    { id, date: DAY, meal_type: 'Lunch', food_name: 'Pasta', quantity: 100, unit: 'g', calories: 200, protein: 10, carbs: 30, fat: 4, source: 'scan', status: 'ready', scan_results: { scan_session_id: 's2' }, created_at: `${DAY}T02:00:00Z`, version: '1' } as unknown as FoodLog,
  ];
  act(() => useFoodStore.getState().reset());
  await act(() => hydrateFoodLog(DAY));
  answerOnce(422);
  await saveAll();
  act(() => editFoodItem(id, { name: 'Big pasta' }));
  await pass();
  expect(server.patches).toEqual([expect.objectContaining({ food_name: 'Big pasta' })]);
});

test('a scan removed before the refusal stays removed', async () => {
  let answer: (reply: unknown) => void = () => undefined;
  fetchMock().mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
  await saveAll();
  act(() => void deleteFoodItem(scanned()[0].id));
  answer({ ok: false, status: 422, json: async () => ({ data: null, error: 'bad' }) });
  await pass();
  expect([scanned(), underReview(), toast()]).toEqual([[], false, undefined]);
});

test('a queued confirm refused when it is replayed goes back under review', async () => {
  await saveAllRefused(401);
  answerOnce(422);
  await act(async () => void (await flush()));
  await pass();
  expect(await stored()).toEqual([]);
  expect(underReview()).toBe(true);
  expect(toast()).toBe(en.offlineQueue.discarded_one);
});

describe('answered after the session ended', () => {
  test.each([401, 503])('a %i is queued for its own account, and shown as saved when it is back', async (status) => {
    await saveThenSignOut(null, status);
    expect(await stored()).toEqual([expect.objectContaining({ account: 'user_a', path: '/api/scan/confirm' })]);
    expect([scanned(), underReview()]).toEqual([[], false]);
    await clerkUser('user_a');
    expect(server.posts.map((p) => p.path)).toEqual(['/api/scan/confirm']);
    expect(await stored()).toEqual([]);
  });

  test.each([401, 503])('a %i is dropped once another account has signed in', async (status) => {
    await saveThenSignOut('user_b', status);
    expect(await stored()).toEqual([]);
    expect([scanned(), underReview(), server.posts]).toEqual([[], false, []]);
  });

  test('a 422 is not kept', async () => {
    await saveThenSignOut(null, 422);
    expect(await stored()).toEqual([]);
    expect([scanned(), underReview()]).toEqual([[], false]);
  });
});
