// PHASE4_ROWS.md row 31: Privacy (src/app/profile/privacy.tsx). Try again on the AI consent
// load-failed notice read the answer again with the notice and the switch left as they were,
// so nothing said a read was running and a second failure looked as if the tap did nothing.
// While it reads, the notice now leaves and the switch waits, disabled and saying so, as it
// does on the first read. A second failure brings the notice back; a success clears it.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import PrivacyScreen from '@/app/profile/privacy';
import { hasAiConsent } from '@/lib/ai/consent';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, allText, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ai: { getConsent: jest.fn(async () => ({ consented_at: null })), revokeConsent: jest.fn() },
    profile: { export: jest.fn() },
  },
}));

jest.mock('@/lib/ai/consent', () => ({
  ...jest.requireActual('@/lib/ai/consent'),
  hasAiConsent: jest.fn(),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const copy = en.settings.privacyDetails;
const consent = hasAiConsent as jest.Mock;
const LOCKED = new Error('keychain locked');

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

type Tree = ReturnType<typeof renderScreen>;
const aiSwitch = (tree: Tree) =>
  findAll(tree, (p) => p.accessibilityRole === 'switch' && p.accessibilityLabel === copy.aiAllow)[0];

/** The next read of consent stays open until it is answered or fails. */
function holdRead() {
  let answer: (given: boolean) => void = () => undefined;
  let fail: () => void = () => undefined;
  consent.mockReturnValueOnce(
    new Promise<boolean>((resolve, reject) => {
      answer = resolve;
      fail = () => reject(LOCKED);
    }),
  );
  return {
    answer: async (given: boolean) => {
      await act(async () => answer(given));
      await settle();
    },
    fail: async () => {
      await act(async () => fail());
      await settle();
    },
  };
}

async function pressRetry(tree: Tree) {
  const retry = findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function')[0];
  await act(async () => (retry.props.onPress as () => void)());
}

beforeEach(async () => {
  await setQueueAccount('user-a');
  jest.spyOn(router, 'canGoBack').mockReturnValue(true);
  consent.mockReset().mockRejectedValueOnce(LOCKED);
});

afterEach(async () => {
  unmountAll();
  jest.restoreAllMocks();
  await act(() => setQueueAccount(null));
});

test('Try again reads as checking, a second failure shows the notice again, and a success clears it', async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <PrivacyScreen />
    </SafeAreaProvider>,
  );
  await settle();
  expect(allText(tree)).toContain(copy.aiLoadFailed);

  const second = holdRead();
  await pressRetry(tree);
  expect(allText(tree)).not.toContain(copy.aiLoadFailed);
  expect(allText(tree)).toContain(copy.aiChecking);
  expect(aiSwitch(tree).props.disabled).toBe(true);

  await second.fail();
  expect(allText(tree)).toContain(copy.aiLoadFailed);
  expect(allText(tree)).not.toContain(copy.aiChecking);
  expect(aiSwitch(tree).props.disabled).toBe(false);
  expect(aiSwitch(tree).props.value).toBe(true);

  const third = holdRead();
  await pressRetry(tree);
  await third.answer(true);
  expect(allText(tree)).not.toContain(copy.aiLoadFailed);
  expect(aiSwitch(tree).props.value).toBe(true);
  expect(aiSwitch(tree).props.disabled).toBe(false);
});
