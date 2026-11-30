// PHASE4_ROWS.md row 31, item 11: the Food tab's insights banner waits for the AI consent of
// the account signed in, and asks again when the account changes. With no consent the slot is
// empty; the Food tab has no consent prompt of its own. Real screen, consent record and queue;
// useInsights is mocked, and fetch answers at once with no rows.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodLogScreen from '@/app/(tabs)/food';
import { __resetAiConsentCache, AI_CONSENT_KEY, hasAiConsent } from '@/lib/ai/consent';
import { useInsights } from '@/lib/data/aiBrain';
import { setQueueAccount } from '@/lib/offline/queue';
import { deleteItem, setItem } from '@/lib/storage/secureStore';
import { act, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonList: () => null,
}));

jest.mock('@/lib/data/aiBrain', () => ({ useInsights: jest.fn() }));

jest.mock('@/lib/ai/consent', () => {
  const actual = jest.requireActual<typeof import('@/lib/ai/consent')>('@/lib/ai/consent');
  return { ...actual, hasAiConsent: jest.fn(actual.hasAiConsent) };
});

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const ANOMALY = {
  id: 'anomaly-1',
  title: 'Unusual spike in sodium',
  body: 'Sodium intake was well above your recent average yesterday.',
  dismissed: false,
  created_at: '2026-01-01T00:00:00.000Z',
};
const insights = useInsights as jest.Mock;

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

const changeTo = async (account: string | null) => {
  await act(() => setQueueAccount(account));
  await settle();
};

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodLogScreen />
    </SafeAreaProvider>,
  );
  await settle();
  return tree;
}

const hasBanner = (tree: Awaited<ReturnType<typeof render>>) =>
  findAll(tree, (p) => p.children === ANOMALY.title).length > 0;

beforeEach(async () => {
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(() =>
    Promise.resolve({ ok: true, status: 200, json: async () => ({ data: [], error: null }) }),
  );
  insights.mockReset().mockReturnValue({ insights: [], anomalies: [ANOMALY], loading: false, isError: false, dismiss: jest.fn() });
  await setQueueAccount('user-a');
  await setItem(AI_CONSENT_KEY, JSON.stringify({ owner: 'user-a', isGiven: true, at: '2026-12-01T00:00:00.000Z', version: 1 }));
  __resetAiConsentCache();
});

afterEach(async () => {
  unmountAll();
  await deleteItem(AI_CONSENT_KEY);
  await setQueueAccount(null);
});

test("A's yes is not B's: the slot empties and no insights are read for B; back to A, it shows again", async () => {
  const tree = await render();
  expect(hasBanner(tree)).toBe(true);

  insights.mockClear();
  await changeTo('user-b');
  expect(hasBanner(tree)).toBe(false);
  expect(insights).not.toHaveBeenCalled();

  await changeTo('user-a');
  expect(hasBanner(tree)).toBe(true);
});

test('a sign-out empties the slot', async () => {
  const tree = await render();
  await changeTo(null);
  expect(hasBanner(tree)).toBe(false);
});

test('while the new account is asked about, the slot is empty', async () => {
  const tree = await render();
  let answerB: (ok: boolean) => void = () => undefined;
  jest.mocked(hasAiConsent).mockReturnValueOnce(new Promise((resolve) => (answerB = resolve)));
  await changeTo('user-b');
  expect(hasBanner(tree)).toBe(false);

  answerB(true);
  await settle();
  expect(hasBanner(tree)).toBe(true);
});

test('an answer about A that comes after the switch does not count for B', async () => {
  let answerA: (ok: boolean) => void = () => undefined;
  jest.mocked(hasAiConsent).mockReturnValueOnce(new Promise((resolve) => (answerA = resolve)));
  const tree = await render();
  await changeTo('user-b');

  answerA(true);
  await settle();
  expect(hasBanner(tree)).toBe(false);
  expect(insights).not.toHaveBeenCalled();
});
