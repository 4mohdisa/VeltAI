// Privacy (src/app/profile/privacy.tsx), the Allow AI processing switch while its answer is
// read. Row 31: it read as off until consent loaded, so a tap then opened the consent screen
// even with consent given. It now waits, disabled and saying so; a given consent turns off by
// withdrawing; a read that failed says so with Retry and never shows the switch as off.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import PrivacyScreen from '@/app/profile/privacy';
import { hasAiConsent, revokeAiConsent } from '@/lib/ai/consent';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, allText, findAll, renderScreen } from './helpers';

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
  revokeAiConsent: jest.fn(),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const copy = en.settings.privacyDetails;
const consent = hasAiConsent as jest.Mock;
const revoke = revokeAiConsent as jest.Mock;

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <PrivacyScreen />
    </SafeAreaProvider>,
  );
  await settle();
  return tree;
}

type Tree = Awaited<ReturnType<typeof render>>;
const aiSwitch = (tree: Tree) =>
  findAll(tree, (p) => p.accessibilityRole === 'switch' && p.accessibilityLabel === copy.aiAllow)[0];
const toggle = async (tree: Tree, on: boolean) => {
  await act(async () => {
    (aiSwitch(tree).props.onValueChange as (v: boolean) => void)(on);
    await new Promise((r) => setImmediate(r));
  });
};

beforeEach(async () => {
  await setQueueAccount('user-a');
  jest.spyOn(router, 'canGoBack').mockReturnValue(true);
  consent.mockReset();
  revoke.mockReset();
});

afterEach(async () => {
  jest.restoreAllMocks();
  await act(() => setQueueAccount(null));
});

test('while consent is read, the switch is disabled, says so and a tap does nothing', async () => {
  let answer: (given: boolean) => void = () => undefined;
  consent.mockReturnValue(new Promise<boolean>((resolve) => (answer = resolve)));
  const tree = await render();

  expect(aiSwitch(tree).props.disabled).toBe(true);
  expect(allText(tree)).toContain(copy.aiChecking);
  await toggle(tree, true);
  await toggle(tree, false);
  expect(router.push).not.toHaveBeenCalled();
  expect(revoke).not.toHaveBeenCalled();

  await act(async () => answer(true));
  await settle();
  expect(aiSwitch(tree).props.disabled).toBe(false);
  expect(allText(tree)).not.toContain(copy.aiChecking);
});

test('consent given: the switch is on, and turning it off withdraws without opening the consent screen', async () => {
  consent.mockResolvedValue(true);
  revoke.mockResolvedValue(true);
  const tree = await render();

  expect(aiSwitch(tree).props.value).toBe(true);
  await toggle(tree, false);
  expect(revoke).toHaveBeenCalledTimes(1);
  expect(router.push).not.toHaveBeenCalled();
  expect(aiSwitch(tree).props.value).toBe(false);
});

test('consent not given: the switch is off, and turning it on opens the consent screen', async () => {
  consent.mockResolvedValue(false);
  const tree = await render();

  expect(aiSwitch(tree).props.value).toBe(false);
  expect(aiSwitch(tree).props.disabled).toBe(false);
  await toggle(tree, true);
  expect(router.push).toHaveBeenCalledWith('/ai-consent');
  expect(revoke).not.toHaveBeenCalled();
});

test('a failed read says so with Retry, never shows the switch as off, and Retry reads again', async () => {
  consent.mockRejectedValueOnce(new Error('keychain locked')).mockResolvedValueOnce(false);
  const tree = await render();

  expect(allText(tree)).toContain(copy.aiLoadFailed);
  expect(aiSwitch(tree).props.value).toBe(true);
  expect(aiSwitch(tree).props.disabled).toBe(false);

  const retry = findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function')[0];
  await act(async () => (retry.props.onPress as () => void)());
  await settle();
  expect(consent).toHaveBeenCalledTimes(2);
  expect(allText(tree)).not.toContain(copy.aiLoadFailed);
  expect(aiSwitch(tree).props.value).toBe(false);
});
