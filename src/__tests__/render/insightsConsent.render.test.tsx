// PHASE4_ROWS.md row 31, item 11: the Insights screen asks for the AI consent of the account
// signed in, again when the account changes and on every return to the screen. The gate is the
// consent screen, which replaces this one. Real screen, consent record and queue; the api, the
// feed hooks and focus are mocked.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import InsightsScreen from '@/app/insights';
import { __resetAiConsentCache, AI_CONSENT_KEY, hasAiConsent, revokeAiConsent } from '@/lib/ai/consent';
import { useInsights } from '@/lib/data/aiBrain';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { deleteItem, setItem } from '@/lib/storage/secureStore';
import { act, allText, renderScreen, unmountAll } from './helpers';

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: { ai: { setConsent: async () => ({ consented: true }), revokeConsent: async () => ({ consented: false }) } },
}));

jest.mock('@/lib/data/aiBrain', () => ({
  useInsights: jest.fn(() => ({ insights: [], anomalies: [], loading: false, isError: false, dismiss: jest.fn() })),
  useBrainProfile: () => ({ profile: null, loading: false, notEnoughData: true }),
}));

jest.mock('@/lib/ai/consent', () => {
  const actual = jest.requireActual<typeof import('@/lib/ai/consent')>('@/lib/ai/consent');
  return { ...actual, hasAiConsent: jest.fn(actual.hasAiConsent) };
});

// As the navigator does it: the effect runs while the screen is in front, and again on return.
const mockFocus = { isInFront: true, listeners: new Set<() => void>() };
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
    useFocusEffect: (effect: () => (() => void) | undefined) =>
      useEffect(() => {
        let stop: (() => void) | undefined;
        const follow = () => {
          stop?.();
          stop = mockFocus.isInFront ? effect() : undefined;
        };
        follow();
        mockFocus.listeners.add(follow);
        return () => {
          mockFocus.listeners.delete(follow);
          stop?.();
        };
      }, [effect]),
  };
});

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const CONSENT_SCREEN = '/ai-consent?from=%2Finsights';

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

const changeTo = async (account: string | null) => {
  await act(() => setQueueAccount(account));
  await settle();
};

const setInFront = async (isInFront: boolean) => {
  mockFocus.isInFront = isInFront;
  act(() => mockFocus.listeners.forEach((follow) => follow()));
  await settle();
};

const giveConsent = async (owner: string) => {
  await setItem(AI_CONSENT_KEY, JSON.stringify({ owner, isGiven: true, at: '2026-12-01T00:00:00.000Z', version: 1 }));
  __resetAiConsentCache();
};

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <InsightsScreen />
    </SafeAreaProvider>,
  );
  await settle();
  return tree;
}

type Tree = Awaited<ReturnType<typeof render>>;

function expectInsights(tree: Tree) {
  expect(allText(tree)).toContain(en.insights.askLume);
  expect(router.replace).not.toHaveBeenCalled();
}

/** Nothing of the feed, and the consent screen opened once. */
function expectGate(tree: Tree) {
  expect(allText(tree)).not.toContain(en.insights.askLume);
  expect(jest.mocked(router.replace).mock.calls).toEqual([[CONSENT_SCREEN]]);
}

beforeEach(async () => {
  mockFocus.isInFront = true;
  jest.mocked(useInsights).mockClear();
  await setQueueAccount('user-a');
  __resetAiConsentCache();
});

afterEach(async () => {
  unmountAll();
  await deleteItem(AI_CONSENT_KEY);
  await setQueueAccount(null);
});

test('consent not given: the gate, and no insights are read', async () => {
  expectGate(await render());
  expect(useInsights).not.toHaveBeenCalled();
});

test('consent given: the insights', async () => {
  await giveConsent('user-a');
  expectInsights(await render());
});

test('consent withdrawn while the screen is open: the gate on return to it', async () => {
  await giveConsent('user-a');
  const tree = await render();
  expectInsights(tree);

  await setInFront(false);
  await act(async () => void (await revokeAiConsent()));
  expect(router.replace).not.toHaveBeenCalled();
  await setInFront(true);
  expectGate(tree);
});

test('an answer that comes while another screen is in front replaces nothing', async () => {
  let answer: (ok: boolean) => void = () => undefined;
  jest.mocked(hasAiConsent).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  const tree = await render();
  await setInFront(false);
  answer(false);
  await settle();
  expect(router.replace).not.toHaveBeenCalled();

  await setInFront(true);
  expectGate(tree);
});

describe('the account changes while the screen is open', () => {
  test("A's yes is not B's: the gate, and no insights are read for B", async () => {
    await giveConsent('user-a');
    const tree = await render();
    expectInsights(tree);

    jest.mocked(useInsights).mockClear();
    await changeTo('user-b');
    expectGate(tree);
    expect(useInsights).not.toHaveBeenCalled();
  });

  test('B has consented: nothing until it is known, then the insights', async () => {
    await giveConsent('user-a');
    const tree = await render();
    let answerB: (ok: boolean) => void = () => undefined;
    jest.mocked(hasAiConsent).mockReturnValueOnce(new Promise((resolve) => (answerB = resolve)));
    await changeTo('user-b');
    expect(allText(tree)).not.toContain(en.insights.askLume);

    answerB(true);
    await settle();
    expectInsights(tree);
  });

  test.each([true, false])('an answer about A, %s, that comes late counts for nothing', async (isGiven) => {
    let answerA: (ok: boolean) => void = () => undefined;
    jest.mocked(hasAiConsent).mockReturnValueOnce(new Promise((resolve) => (answerA = resolve)));
    const tree = await render();
    await giveConsent('user-b');
    await changeTo('user-b');
    expectInsights(tree);

    await changeTo('user-c');
    jest.mocked(router.replace).mockClear();
    answerA(isGiven);
    await settle();
    expect(allText(tree)).not.toContain(en.insights.askLume);
    expect(router.replace).not.toHaveBeenCalled();
  });

  test('a sign-out empties the screen and opens nothing over the sign-in screen', async () => {
    await giveConsent('user-a');
    const tree = await render();
    await changeTo(null);
    expect(allText(tree)).not.toContain(en.insights.askLume);
    expect(router.replace).not.toHaveBeenCalled();

    await changeTo('user-b');
    expectGate(tree);
  });

  test('behind another screen, it empties but replaces nothing until it is in front again', async () => {
    await giveConsent('user-a');
    const tree = await render();
    await setInFront(false);
    await changeTo('user-b');
    expect(allText(tree)).not.toContain(en.insights.askLume);
    expect(router.replace).not.toHaveBeenCalled();

    await setInFront(true);
    expectGate(tree);
  });
});
