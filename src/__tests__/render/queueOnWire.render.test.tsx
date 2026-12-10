// PHASE4_ROWS.md row 31: a write is on the wire when its user signs out, and then fails.
// It is queued for the account that began it, and never sent by another. Real
// AppStateProvider, ClerkBridge, mutations and queue; Clerk is mocked, the clock is fake
// and fetch is mocked (foodServerMock.ts).
import { useEffect, type ReactElement } from 'react';

import type { FoodLog } from '@/lib/api';
import { AppStateProvider, useAppState } from '@/lib/auth/appState';
import { ClerkBridge } from '@/lib/auth/ClerkBridge';
import type { AuthEvent } from '@/lib/auth/machine';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { deleteFoodItem, editFoodItem, logGymSession, logMeal } from '@/lib/data/mutations';
import { saveScannedItem } from '@/lib/data/scan';
import { useGymStore } from '@/lib/data/gymStore';
import { __resetForTests } from '@/lib/offline/queue';
import { getItem } from '@/lib/storage/secureStore';
import { installFoodServer, PAST_DEADLINE_MS, type FoodServer } from './foodServerMock';
import { act, renderScreen } from './helpers';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

jest.mock('@/lib/billing/purchases', () => ({
  onAuthUserChanged: jest.fn().mockResolvedValue(undefined),
}));

const mockAuth = { isLoaded: true, isSignedIn: true, userId: 'user_a' as string | null };
const mockGetToken = jest.fn(async () => mockAuth.userId);
const mockSignOut = jest.fn(async () => undefined);
jest.mock('@clerk/clerk-expo', () => ({
  useAuth: () => ({ ...mockAuth, getToken: mockGetToken, signOut: mockSignOut }),
}));

const DAY = '2026-11-30';
const MEAL = { name: 'Oats', quantityG: 100, calories: 200, protein: 10, carbs: 30, fat: 4 };
type Stored = { account: string; path: string; body: Record<string, unknown> };
type Reply = () => Promise<unknown>;

let server: FoodServer;
/** A new food each test: the app remembers a landed one for the whole session. */
let rowId: string;
let tests = 0;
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

const fetchMock = () => globalThis.fetch as unknown as jest.Mock;
const pass = (ms = 0) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));
const stored = async () => JSON.parse((await getItem('lume.offline.queue')) ?? '[]') as Stored[];
const answered = (status: number, data: unknown = null): Reply => async () => ({
  ok: status < 300,
  status,
  json: async () => ({ data, error: status < 300 ? null : 'failed' }),
});
const lost: Reply = () => Promise.reject(new TypeError('Network request failed'));
const landed = () => answered(201, { id: rowId, version: '1' });
const sent = () => [...server.posts, ...server.patches, ...server.deletes];

async function clerkUser(userId: string | null) {
  Object.assign(mockAuth, { isSignedIn: userId !== null, userId });
  act(() => tree.update(app()));
  await pass();
}
async function signOut(event: AuthEvent = { type: 'SIGN_OUT' }) {
  act(() => dispatch(event));
  await clerkUser(null);
}
/** Run `write`, and hold its first request until the returned function answers it. */
async function onWire(write: () => void): Promise<(reply: Reply) => Promise<void>> {
  let answer: (reply: Promise<unknown>) => void = () => undefined;
  fetchMock().mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
  act(write);
  await pass();
  return async (reply) => {
    answer(reply());
    await pass();
  };
}

const addMeal = () => logMeal('Lunch', MEAL, 'manual', false, DAY);
function confirmScan(): string {
  const id = useFoodStore.getState().logMeal('Lunch', MEAL, 'photo', false, DAY);
  useFoodStore.getState().updateScannedItem(id, { status: 'ready', scanSessionId: 's1' });
  saveScannedItem(id);
  return id;
}

const WRITES: [string, () => void, Partial<Stored>][] = [
  ['a food add', () => void addMeal(), { path: '/api/food/logs', body: expect.objectContaining({ food_name: 'Oats' }) }],
  ['a scan confirm', () => void confirmScan(), { path: '/api/scan/confirm', body: expect.objectContaining({ scan_session_id: 's1' }) }],
  ['a workout', () => logGymSession({ durationMin: 30 }, { name: 'Push' }), { path: '/api/gym/sessions' }],
  ['an edit', () => editFoodItem(rowId, { calories: 300 }), { path: '/api/food/logs/{id}', body: { calories: 300 } }],
  ['a delete', () => deleteFoodItem(rowId), { path: '/api/food/logs/{id}#delete', body: { id: expect.any(String), day: DAY } }],
];

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 9, 0) });
  rowId = `99999999-9999-4999-8999-${String(++tests).padStart(12, '0')}`;
  await __resetForTests();
  useFoodStore.getState().reset();
  useGymStore.getState().reset();
  useGymStore.setState((s) => ({ streak: { ...s.streak, gymLoggedToday: false } }));
  server = installFoodServer();
  server.rows = [
    { id: rowId, date: DAY, meal_type: 'Lunch', food_name: 'Rice', quantity: 100, unit: 'g', calories: 200, protein: 4, carbs: 40, fat: 1, source: 'manual', created_at: `${DAY}T02:00:00Z`, version: '1' } as FoodLog,
  ];
  Object.assign(mockAuth, { isSignedIn: true, userId: 'user_a' });
  tree = renderScreen(app());
  await pass();
  await hydrateFoodLog(DAY);
});
afterEach(async () => {
  await pass(PAST_DEADLINE_MS);
  jest.useRealTimers();
});

describe.each(WRITES)('%s on the wire at sign-out', (_name, write, entry) => {
  test.each([
    ['a lost connection', lost],
    ['a 503', answered(503)],
  ])('is queued for its own account after %s, and never sent by another', async (_case, reply) => {
    const answer = await onWire(write);
    await signOut();
    await answer(reply);
    expect(await stored()).toEqual([expect.objectContaining({ ...entry, account: 'user_a' })]);

    await clerkUser('user_b');
    await pass(PAST_DEADLINE_MS);
    await clerkUser(null);
    await clerkUser('user_a');
    expect([sent(), await stored()]).toEqual([[], []]);
  });

  test('is queued when the deadline passes with no answer', async () => {
    await onWire(write);
    await signOut();
    await pass(PAST_DEADLINE_MS);
    expect(await stored()).toEqual([expect.objectContaining({ ...entry, account: 'user_a' })]);
  });

  test('is sent once when the same account is back', async () => {
    const answer = await onWire(write);
    await signOut({ type: 'SESSION_ENDED' });
    await answer(lost);
    await clerkUser('user_a');
    await clerkUser(null);
    await clerkUser('user_a');
    expect(sent().length).toBeGreaterThan(0);
    expect(new Set(sent().map((request) => JSON.stringify(request))).size).toBe(sent().length);
    expect(await stored()).toEqual([]);
  });

  test('is dropped when it fails after another account signed in', async () => {
    const answer = await onWire(write);
    await signOut();
    await clerkUser('user_b');
    await answer(lost);
    expect(await stored()).toEqual([]);
    await clerkUser(null);
    await clerkUser('user_b');
    expect([sent(), await stored()]).toEqual([[], []]);
  });

  test('is dropped when the account was deleted', async () => {
    const answer = await onWire(write);
    await signOut({ type: 'ACCOUNT_DELETED' });
    await answer(lost);
    expect(await stored()).toEqual([]);
  });

  test('is not queued when the server refuses it', async () => {
    const answer = await onWire(write);
    await signOut();
    await answer(answered(422));
    expect(await stored()).toEqual([]);
  });
});

describe.each([
  ['a food add', addMeal],
  ['a scan confirm', confirmScan],
])('a change made while %s is on the wire', (_name, create) => {
  async function changeOnWire(change: (id: string) => void) {
    let id = '';
    const answer = await onWire(() => {
      id = create();
    });
    act(() => change(id));
    await signOut();
    return answer;
  }
  const edit = (id: string) => editFoodItem(id, { calories: 300 });
  const editTwice = (id: string) => {
    edit(id);
    editFoodItem(id, { protein: 20 });
  };

  test('waits for its account as a PATCH when the save lands after the sign-out', async () => {
    const answer = await changeOnWire(editTwice);
    await answer(landed());
    expect(await stored()).toEqual([
      expect.objectContaining({ account: 'user_a', path: '/api/food/logs/{id}', body: { calories: 300, protein: 20 } }),
    ]);
    await clerkUser('user_b');
    expect([sent(), await stored()]).toEqual([[], []]);
  });

  test('goes with the save when that fails after the sign-out', async () => {
    const answer = await changeOnWire(edit);
    await answer(lost);
    expect(await stored()).toEqual([expect.objectContaining({ account: 'user_a', body: expect.objectContaining({ calories: 300 }) })]);
  });

  test('a delete waits for its account when the save lands', async () => {
    const landing = await changeOnWire(deleteFoodItem);
    await landing(landed());
    expect(await stored()).toEqual([expect.objectContaining({ account: 'user_a', body: { id: rowId, day: DAY } })]);
    await clerkUser('user_b');
    expect([sent(), await stored()]).toEqual([[], []]);
  });

  test('a delete takes back a save that fails', async () => {
    const answer = await changeOnWire(deleteFoodItem);
    await answer(lost);
    expect(await stored()).toEqual([]);
  });

  test('its PATCH, on the wire itself at sign-out, waits for its account', async () => {
    let id = '';
    const answer = await onWire(() => {
      id = create();
    });
    act(() => edit(id));
    const answerPatch = await onWire(() => undefined);
    await answer(landed());
    await signOut();
    await answerPatch(lost);
    expect(await stored()).toEqual([expect.objectContaining({ account: 'user_a', path: '/api/food/logs/{id}', body: { calories: 300 } })]);
    await clerkUser('user_b');
    expect([sent(), await stored()]).toEqual([[], []]);
  });
});

test('the PATCH that follows a replayed scan confirm waits for its account', async () => {
  server.mode = 'down';
  let id = '';
  act(() => {
    id = confirmScan();
  });
  await pass();
  act(() => editFoodItem(id, { calories: 300 }));
  await pass();
  server.mode = 'ok';
  server.posts.length = 0;
  fetchMock().mockImplementationOnce(landed());
  const answerPatch = await onWire(() => undefined);
  act(() => tree.unmount());
  tree = renderScreen(app());
  await pass();
  await signOut();
  await answerPatch(lost);
  expect(await stored()).toEqual([expect.objectContaining({ account: 'user_a', path: '/api/food/logs/{id}', body: { calories: 300 } })]);
  await clerkUser('user_b');
  expect([sent(), await stored()]).toEqual([[], []]);
});

describe('two edits of one food', () => {
  async function twoEdits() {
    const answer = await onWire(() => editFoodItem(rowId, { calories: 300 }));
    act(() => editFoodItem(rowId, { protein: 20 }));
    await pass();
    await signOut();
    return answer;
  }

  test('are kept together when the first fails after the sign-out', async () => {
    const answer = await twoEdits();
    await answer(lost);
    expect(await stored()).toEqual([expect.objectContaining({ body: { calories: 300, protein: 20 }, version: '1' })]);
  });

  test('leave the second for its account, on the new version, when the first lands', async () => {
    const answer = await twoEdits();
    await answer(answered(200, { id: rowId, version: '2' }));
    expect(await stored()).toEqual([expect.objectContaining({ account: 'user_a', body: { calories: 300, protein: 20 }, version: '2' })]);
  });

  test('each stay with the session they were made in when the same account is back', async () => {
    const answer = await onWire(() => editFoodItem(rowId, { calories: 300 }));
    await signOut();
    await clerkUser('user_a');
    act(() => editFoodItem(rowId, { protein: 20 }));
    await pass();
    expect(server.patches).toEqual([expect.objectContaining({ protein: 20 })]);
    await answer(lost);
    expect(await stored()).toEqual([expect.objectContaining({ account: 'user_a', body: { calories: 300 }, version: '1' })]);
  });

  test('are not kept once the food is deleted', async () => {
    const answer = await onWire(() => editFoodItem(rowId, { calories: 300 }));
    act(() => void deleteFoodItem(rowId));
    await pass();
    await signOut();
    await answer(lost);
    expect(await stored()).toEqual([]);
  });
});
