// PHASE4_ROWS.md row 31, bug 13: the Food tab's insights banner follows AI consent given or
// withdrawn elsewhere while the tab stays mounted, in the account that answered only. Real
// screen, consent record and queue; useInsights and the consent requests are mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodLogScreen from '@/app/(tabs)/food';
import { __resetAiConsentCache, acceptAiConsent, AI_CONSENT_KEY, hasAiConsent, revokeAiConsent } from '@/lib/ai/consent';
import { api } from '@/lib/api';
import { useInsights } from '@/lib/data/aiBrain';
import { setQueueAccount } from '@/lib/offline/queue';
import * as storage from '@/lib/storage/secureStore';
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

const settle = (change: () => unknown = () => undefined) =>
  act(async () => {
    await change();
    await new Promise((r) => setImmediate(r));
  });

const storeAnswer = (isGiven: boolean) =>
  storage.setItem(
    AI_CONSENT_KEY,
    JSON.stringify({ owner: 'user-a', isGiven, at: '2026-12-01T00:00:00.000Z', version: 1 }),
  );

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
  jest.spyOn(api.ai, 'setConsent').mockResolvedValue({ consented: true });
  jest.spyOn(api.ai, 'revokeConsent').mockResolvedValue({ consented: false });
  insights.mockReset().mockReturnValue({ insights: [], anomalies: [ANOMALY], loading: false, isError: false, dismiss: jest.fn() });
  await setQueueAccount('user-a');
  await storeAnswer(true);
  __resetAiConsentCache();
});

afterEach(async () => {
  unmountAll();
  jest.restoreAllMocks();
  await storage.deleteItem(AI_CONSENT_KEY);
  await setQueueAccount(null);
});

test('consent withdrawn elsewhere empties the slot; given again, the banner is back', async () => {
  const tree = await render();
  expect(hasBanner(tree)).toBe(true);

  await settle(revokeAiConsent);
  expect(hasBanner(tree)).toBe(false);

  await settle(acceptAiConsent);
  expect(hasBanner(tree)).toBe(true);
});

test('consent given elsewhere shows the banner, with no insights read before it', async () => {
  await storeAnswer(false);
  const tree = await render();
  expect(hasBanner(tree)).toBe(false);
  expect(insights).not.toHaveBeenCalled();

  await settle(acceptAiConsent);
  expect(hasBanner(tree)).toBe(true);
});

test('a withdrawal the server did not take leaves the banner', async () => {
  jest.mocked(api.ai.revokeConsent).mockRejectedValueOnce(new Error('network'));
  const tree = await render();
  await settle(() => revokeAiConsent().catch(() => undefined));
  expect(hasBanner(tree)).toBe(true);
});

test('a yes undone because its device record was not saved empties the slot again', async () => {
  await storeAnswer(false);
  const tree = await render();
  let isSaved: (ok: boolean) => void = () => undefined;
  jest.spyOn(storage, 'setItem').mockReturnValueOnce(new Promise((resolve) => (isSaved = resolve)));
  let accepting: Promise<boolean> = Promise.resolve(true);
  await settle(() => {
    accepting = acceptAiConsent();
    return undefined;
  });
  expect(hasBanner(tree)).toBe(true);

  await settle(() => isSaved(false));
  expect(await accepting).toBe(false);
  expect(hasBanner(tree)).toBe(false);
});

test('a yes asked about before a withdrawal does not count after it', async () => {
  let answer: (ok: boolean) => void = () => undefined;
  jest.mocked(hasAiConsent).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  const tree = await render();
  await settle(revokeAiConsent);

  await settle(() => answer(true));
  expect(hasBanner(tree)).toBe(false);
  expect(insights).not.toHaveBeenCalled();
});

test("an account switch resets the slot, and A's answer that lands later changes nothing for B", async () => {
  let land: (answer: { consented: boolean }) => void = () => undefined;
  jest.mocked(api.ai.setConsent).mockReturnValueOnce(new Promise((resolve) => (land = resolve)));
  await storeAnswer(false);
  const tree = await render();
  const accepting = acceptAiConsent();

  await settle(() => setQueueAccount('user-b'));
  await settle(() => land({ consented: true }));
  expect(await accepting).toBe(false);
  expect(hasBanner(tree)).toBe(false);

  await settle(acceptAiConsent);
  expect(hasBanner(tree)).toBe(true);
  await settle(() => setQueueAccount('user-a'));
  expect(hasBanner(tree)).toBe(false);
});

test('an answer about A given while the switch is still being stored mounts no insights read', async () => {
  let answer: (ok: boolean) => void = () => undefined;
  jest.mocked(hasAiConsent).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  await render();
  let isStored: (ok: boolean) => void = () => undefined;
  jest.spyOn(storage, 'setItem').mockReturnValueOnce(new Promise((resolve) => (isStored = resolve)));
  let switching: Promise<void> = Promise.resolve();
  await settle(() => {
    switching = setQueueAccount('user-b');
    answer(true);
    return undefined;
  });
  expect(insights).not.toHaveBeenCalled();

  await settle(() => {
    isStored(true);
    return switching;
  });
  expect(insights).not.toHaveBeenCalled();
});
