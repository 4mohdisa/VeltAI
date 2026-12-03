// PHASE4_ROWS.md row 5b: the AI consent screen (src/app/ai-consent.tsx).
// Allow records the server consent through api.ai.setConsent, then the device
// flag, then returns to the screen that asked (`from`, else back); Not now and
// Back record nothing and go back, or to the Food tab with no history; a failed
// save shows ErrorState with Try again. The api and the secure store are
// mocked; no network.
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import AiConsentScreen from '@/app/ai-consent';
import { useToastStore } from '@/components/display/toastStore';
import { __resetAiConsentCache, acceptAiConsent, AI_CONSENT_KEY, revokeAiConsent } from '@/lib/ai/consent';
import { api } from '@/lib/api';
import en from '@/lib/i18n/locales/en.json';
import { closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import { setItem } from '@/lib/storage/secureStore';
import { act, allText, buttonWithTitle, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('@/lib/api', () => ({ api: { ai: { setConsent: jest.fn(), revokeConsent: jest.fn() } } }));

const mockCanGoBack = jest.fn(() => true);
// As the navigator does it: the effect runs while the screen is in front, and again on return.
const mockFocus = { isInFront: true, listeners: new Set<() => void>() };
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => mockCanGoBack() },
    useLocalSearchParams: jest.fn(() => ({})),
    useFocusEffect: (effect: () => () => void) =>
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

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonList: () => null,
}));

jest.mock('@/lib/storage/secureStore', () => ({
  ...jest.requireActual('@/lib/storage/secureStore'),
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(true),
}));

const setConsent = api.ai.setConsent as jest.Mock;
const copy = en.aiConsent.screen;

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const render = () =>
  renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <AiConsentScreen />
    </SafeAreaProvider>,
  );

beforeEach(() => {
  mockFocus.isInFront = true;
  __resetAiConsentCache();
  setConsent.mockReset().mockResolvedValue({ consented: true });
  (setItem as jest.Mock).mockClear();
  (router.back as jest.Mock).mockClear();
  (router.replace as jest.Mock).mockClear();
  mockCanGoBack.mockReturnValue(true);
  jest.mocked(useLocalSearchParams).mockReturnValue({});
});

type Tree = ReturnType<typeof renderScreen>;

const press = async (tree: Tree, title: string) => {
  await act(async () => {
    (buttonWithTitle(tree, title)?.props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });
};

test('shows what is sent, to whom, why and how to withdraw', () => {
  const text = allText(render());
  for (const line of [copy.what, copy.who, copy.why, copy.withdraw]) expect(text).toContain(line);
});

test('Allow and Not now carry equal weight', () => {
  const tree = render();
  expect(buttonWithTitle(tree, copy.accept)?.props.variant).toBe('secondary');
  expect(buttonWithTitle(tree, copy.decline)?.props.variant).toBe('secondary');
});

test('while saving, Allow shows loading and both buttons are disabled', async () => {
  setConsent.mockReturnValue(new Promise(() => {}));
  const tree = render();
  await press(tree, copy.accept);
  expect(buttonWithTitle(tree, copy.accept)?.props.loading).toBe(true);
  expect(buttonWithTitle(tree, copy.accept)?.props.disabled).toBe(true);
  expect(buttonWithTitle(tree, copy.decline)?.props.disabled).toBe(true);
});

test('Allow records the server consent, then the device flag, and goes back', async () => {
  setConsent.mockResolvedValue({ consented: true });
  const tree = render();
  await press(tree, copy.accept);
  expect(setConsent).toHaveBeenCalledTimes(1);
  expect(setItem).toHaveBeenCalledWith(AI_CONSENT_KEY, expect.stringContaining('"isGiven":true'));
  expect(router.back).toHaveBeenCalledTimes(1);
});

test('two presses of Allow in the same moment save once and go back once', async () => {
  const tree = render();
  const onPress = buttonWithTitle(tree, copy.accept)?.props.onPress as () => void;
  await act(async () => {
    onPress();
    onPress();
    await new Promise((r) => setImmediate(r));
  });
  expect(setConsent).toHaveBeenCalledTimes(1);
  expect(router.back).toHaveBeenCalledTimes(1);
});

test('a failed save shows ErrorState, keeps the device flag unset, and Try again saves and goes back', async () => {
  setConsent.mockRejectedValueOnce(new Error('offline'));
  const tree = render();
  await press(tree, copy.accept);
  expect(allText(tree)).toContain(copy.error);
  expect(setItem).not.toHaveBeenCalled();
  expect(router.back).not.toHaveBeenCalled();

  setConsent.mockResolvedValueOnce({ consented: true });
  await press(tree, en.common.tryAgain);
  expect(setConsent).toHaveBeenCalledTimes(2);
  expect(setItem).toHaveBeenCalledWith(AI_CONSENT_KEY, expect.stringContaining('"isGiven":true'));
  expect(router.back).toHaveBeenCalledTimes(1);
});

test('two presses of Try again in the same moment save once and go back once', async () => {
  setConsent.mockRejectedValueOnce(new Error('offline'));
  const tree = render();
  await press(tree, copy.accept);
  const onPress = buttonWithTitle(tree, en.common.tryAgain)?.props.onPress as () => void;
  await act(async () => {
    onPress();
    onPress();
    await new Promise((r) => setImmediate(r));
  });
  expect(setConsent).toHaveBeenCalledTimes(2);
  expect(router.back).toHaveBeenCalledTimes(1);
});

test('Not now stores nothing and goes back', async () => {
  const tree = render();
  await press(tree, copy.decline);
  expect(setConsent).not.toHaveBeenCalled();
  expect(setItem).not.toHaveBeenCalled();
  expect(router.back).toHaveBeenCalledTimes(1);
});

describe('Fix 15a: consent returns to the screen that asked', () => {
  test('granted with an origin lands on that screen, not the one before it', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ from: '/insights' });
    setConsent.mockResolvedValue({ consented: true });
    const tree = render();
    await press(tree, copy.accept);
    expect(router.replace).toHaveBeenCalledWith('/insights');
    expect(router.back).not.toHaveBeenCalled();
  });

  test('granted with no origin and no history falls back to the Food tab', async () => {
    mockCanGoBack.mockReturnValue(false);
    setConsent.mockResolvedValue({ consented: true });
    const tree = render();
    await press(tree, copy.accept);
    expect(router.replace).toHaveBeenCalledWith('/(tabs)/food');
    expect(router.back).not.toHaveBeenCalled();
  });

  test('declined with an origin goes back, so the asking screen cannot ask again', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ from: '/insights' });
    const tree = render();
    await press(tree, copy.decline);
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(router.replace).not.toHaveBeenCalled();
  });

  test('declined with no history falls back to the Food tab', async () => {
    mockCanGoBack.mockReturnValue(false);
    const tree = render();
    await press(tree, copy.decline);
    expect(router.replace).toHaveBeenCalledWith('/(tabs)/food');
  });

  test('Back with no history falls back to the Food tab', async () => {
    mockCanGoBack.mockReturnValue(false);
    const tree = render();
    await act(async () => {
      (findAll(tree, (p) => p.accessibilityLabel === en.common.goBack && typeof p.onPress === 'function')[0].props
        .onPress as () => void)();
    });
    expect(router.replace).toHaveBeenCalledWith('/(tabs)/food');
  });

  test('an origin that is not an app path is ignored', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ from: '//evil.example' });
    setConsent.mockResolvedValue({ consented: true });
    const tree = render();
    await press(tree, copy.accept);
    expect(router.replace).not.toHaveBeenCalled();
    expect(router.back).toHaveBeenCalledTimes(1);
  });
});

describe('row 5, item 14: a save answered late', () => {
  /** Press Allow, and hold the save until it lands or fails. */
  async function allowAndHold(from?: string) {
    let land: () => void = () => undefined;
    let fail: (e: Error) => void = () => undefined;
    setConsent.mockReturnValueOnce(
      new Promise<void>((resolve, reject) => {
        land = resolve;
        fail = reject;
      }),
    );
    jest.mocked(useLocalSearchParams).mockReturnValue(from ? { from } : {});
    const tree = render();
    await press(tree, copy.accept);
    const settle = (end: () => void) =>
      act(async () => {
        end();
        await new Promise((r) => setImmediate(r));
      });
    return { tree, land: () => settle(land), fail: () => settle(() => fail(new Error('offline'))) };
  }

  const toast = () => useToastStore.getState().current;
  const expectNoNavigation = () => {
    expect(router.back).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  };

  const LEAVING: [string, () => Promise<void>][] = [
    ['an account change', () => setQueueAccount('user-b')],
    ['a sign-out', closeQueueSession],
  ];

  beforeEach(async () => {
    useToastStore.getState().dismiss();
    await setQueueAccount('user-a');
    (setItem as jest.Mock).mockClear();
  });
  afterEach(async () => {
    unmountAll();
    await setQueueAccount(null);
  });

  test('failed on screen, in the same account: the notice, no toast', async () => {
    const { tree, fail } = await allowAndHold('/insights');
    await fail();
    expect(allText(tree)).toContain(copy.error);
    expect(toast()).toBeNull();
    expectNoNavigation();
  });

  test('failed after the screen was left, in the same account: the toast', async () => {
    const { fail } = await allowAndHold('/insights');
    unmountAll();
    await fail();
    expect(toast()).toMatchObject({ message: copy.error, tone: 'error' });
    expectNoNavigation();
  });

  test('saved after the screen was left: stored, with no toast and no navigation', async () => {
    const { land } = await allowAndHold('/insights');
    unmountAll();
    await land();
    expect(setItem).toHaveBeenCalledWith(AI_CONSENT_KEY, expect.stringContaining('"owner":"user-a"'));
    expect(toast()).toBeNull();
    expectNoNavigation();
  });

  /** Press Allow, and hold the device write of a consent the server has. */
  async function allowAndHoldWrite() {
    let save: (isSaved: boolean) => void = () => undefined;
    setConsent.mockResolvedValueOnce({ consented: true });
    jest.mocked(setItem).mockReturnValueOnce(new Promise((resolve) => (save = resolve)));
    jest.mocked(useLocalSearchParams).mockReturnValue({ from: '/insights' });
    const tree = render();
    await press(tree, copy.accept);
    expect(setItem).toHaveBeenCalledWith(AI_CONSENT_KEY, expect.stringContaining('"owner":"user-a"'));
    const finish = (isSaved: boolean) =>
      act(async () => {
        save(isSaved);
        await new Promise((r) => setImmediate(r));
      });
    return { tree, finish };
  }

  test('the device write failed on screen, in the same account: the notice, and Try again saves and returns', async () => {
    const { tree, finish } = await allowAndHoldWrite();
    await finish(false);
    expect(allText(tree)).toContain(copy.error);
    expect(toast()).toBeNull();
    expectNoNavigation();

    setConsent.mockResolvedValueOnce({ consented: true });
    await press(tree, en.common.tryAgain);
    expect(router.replace).toHaveBeenCalledWith('/insights');
  });

  test('the device write succeeded: no notice, and back to the screen that asked', async () => {
    const { tree, finish } = await allowAndHoldWrite();
    await finish(true);
    expect(allText(tree)).not.toContain(copy.error);
    expect(toast()).toBeNull();
    expect(router.replace).toHaveBeenCalledWith('/insights');
  });

  test('the device write failed after the screen was left: no toast and no navigation', async () => {
    const { finish } = await allowAndHoldWrite();
    unmountAll();
    await finish(false);
    expect(toast()).toBeNull();
    expectNoNavigation();
  });

  describe('behind another screen, in the same account', () => {
    const expectReady = (tree: Tree) => {
      expect(allText(tree)).not.toContain(copy.error);
      expectNoNavigation();
      expect(buttonWithTitle(tree, copy.accept)?.props.disabled).toBe(false);
    };

    const setInFront = (isInFront: boolean) =>
      act(async () => {
        mockFocus.isInFront = isInFront;
        mockFocus.listeners.forEach((follow) => follow());
        await new Promise((r) => setImmediate(r));
      });

    async function saveBehind() {
      const { tree, finish } = await allowAndHoldWrite();
      await setInFront(false);
      await finish(true);
      return tree;
    }

    test('the device write failed: no notice, no toast, no navigation, and Allow is ready again', async () => {
      const { tree, finish } = await allowAndHoldWrite();
      await setInFront(false);
      await finish(false);
      expectReady(tree);
      expect(toast()).toBeNull();
    });

    test('saved: Allow and Not now are not ready, and it returns only when in front again', async () => {
      const tree = await saveBehind();
      expect(buttonWithTitle(tree, copy.accept)?.props.disabled).toBe(true);
      expect(buttonWithTitle(tree, copy.accept)?.props.loading).toBe(false);
      expect(buttonWithTitle(tree, copy.decline)?.props.disabled).toBe(true);
      expect(allText(tree)).not.toContain(copy.error);
      expect(toast()).toBeNull();
      expectNoNavigation();

      await setInFront(true);
      expect(jest.mocked(router.replace).mock.calls).toEqual([['/insights']]);
    });

    test.each<[string, () => Promise<unknown>]>([
      ['withdrawn', revokeAiConsent],
      ['followed by an account change', () => setQueueAccount('user-b')],
      ['followed by a sign-out', closeQueueSession],
    ])('saved, then %s before the return: no navigation, and Allow is ready again', async (_label, end) => {
      const tree = await saveBehind();
      await act(async () => void (await end()));
      await setInFront(true);
      expectReady(tree);
      expect(toast()).toBeNull();
    });

    describe('consent given on another consent screen', () => {
      /** The screen opened from Insights, then covered while `end` happens, then in front again. */
      async function returnAfter(end: () => Promise<unknown>, beforeCovered?: (tree: Tree) => Promise<void>) {
        jest.mocked(useLocalSearchParams).mockReturnValue({ from: '/insights' });
        const tree = render();
        await setInFront(true);
        await beforeCovered?.(tree);
        await setInFront(false);
        await act(async () => void (await end()));
        expectNoNavigation();
        await setInFront(true);
        return tree;
      }

      const failToSave = async (tree: Tree) => {
        setConsent.mockRejectedValueOnce(new Error('offline'));
        await press(tree, copy.accept);
        expect(allText(tree)).toContain(copy.error);
      };

      test.each([
        ['not answered', undefined],
        ['with a failed save', failToSave],
      ])('%s here: accepted on return, with Allow not ready and one return', async (_label, beforeCovered) => {
        const tree = await returnAfter(acceptAiConsent, beforeCovered);
        expect(buttonWithTitle(tree, copy.accept)?.props.disabled).toBe(true);
        expect(buttonWithTitle(tree, copy.decline)?.props.disabled).toBe(true);
        expect(allText(tree)).not.toContain(copy.error);
        expect(jest.mocked(router.replace).mock.calls).toEqual([['/insights']]);
        expect(router.back).not.toHaveBeenCalled();
      });

      test('a consent the device had when the screen opened (the server refused it): Allow stays ready', async () => {
        await acceptAiConsent();
        expectReady(await returnAfter(async () => undefined));
      });

      test('by the next account: no navigation for a screen the last one opened', async () => {
        const tree = await returnAfter(async () => {
          await setQueueAccount('user-b');
          await acceptAiConsent();
        });
        expectReady(tree);
      });
    });

    test('the server failed: the toast, as after leaving', async () => {
      const { tree, fail } = await allowAndHold('/insights');
      await setInFront(false);
      await fail();
      expectReady(tree);
      expect(toast()).toMatchObject({ message: copy.error, tone: 'error' });
    });
  });

  describe.each(LEAVING)('after %s', (_label, leave) => {
    test.each([
      ['succeeded', true],
      ['failed', false],
    ])('the device write %s: no notice, no toast, no navigation, and Allow is ready again', async (_outcome, isSaved) => {
      const { tree, finish } = await allowAndHoldWrite();
      await act(leave);
      await finish(isSaved);
      expect(allText(tree)).not.toContain(copy.error);
      expect(toast()).toBeNull();
      expectNoNavigation();
      expect(buttonWithTitle(tree, copy.accept)?.props.disabled).toBe(false);
    });

    test.each(['fail', 'land'] as const)('%s: no notice, no toast, no navigation, and Allow is ready again', async (end) => {
      const held = await allowAndHold('/insights');
      await act(leave);
      await held[end]();
      expect(allText(held.tree)).not.toContain(copy.error);
      expect(toast()).toBeNull();
      expectNoNavigation();
      expect(setItem).not.toHaveBeenCalledWith(AI_CONSENT_KEY, expect.anything());
      expect(buttonWithTitle(held.tree, copy.accept)?.props.disabled).toBe(false);
    });

    test('failed after the screen was left too: no toast', async () => {
      const { fail } = await allowAndHold('/insights');
      unmountAll();
      await leave();
      await fail();
      expect(toast()).toBeNull();
      expectNoNavigation();
    });
  });
});
