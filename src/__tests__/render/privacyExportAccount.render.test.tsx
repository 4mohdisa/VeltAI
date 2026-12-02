// Row 31: the Privacy screen's Export (src/app/profile/privacy.tsx) belongs to the account
// that asked. An export of A answered after a switch or sign-out opens no share sheet and
// says nothing, and the row is free for the next account. The API client is mocked, the queue is real.
import { Share } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import PrivacyScreen from '@/app/profile/privacy';
import { useToastStore } from '@/components/display/toastStore';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, allText, findAll, renderScreen, unmountAll } from './helpers';

const mockExport = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ai: { getConsent: jest.fn().mockResolvedValue({ consented: false, consented_at: null }) },
    profile: { export: () => mockExport() },
  },
}));

jest.mock('@/lib/ai/consent', () => ({
  ...jest.requireActual('@/lib/ai/consent'),
  hasAiConsent: jest.fn().mockResolvedValue(false),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.dismissedAction });

beforeEach(async () => {
  await setQueueAccount('user-a');
  mockExport.mockReset();
  share.mockClear();
  useToastStore.getState().dismiss();
});

afterEach(async () => {
  unmountAll();
  await settle();
  await setQueueAccount(null);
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
const tapExport = async (tree: Tree) => {
  const row = findAll(tree, (p) => p.accessibilityRole === 'button' && p.accessibilityHint === en.settings.exportHint)[0];
  await act(async () => {
    (row.props.onPress as () => void)();
  });
  await settle();
};

test.each([
  ['lands', 'user-b'],
  ['lands', null],
  ['fails', 'user-b'],
  ['fails', null],
])("A's export that %s after the change to %s opens no share sheet and says nothing", async (outcome, account) => {
  let answer: () => void = () => undefined;
  mockExport.mockReturnValueOnce(
    new Promise((resolve, reject) => {
      answer = () => (outcome === 'lands' ? resolve({ profile: 'of A' }) : reject(new Error('offline')));
    }),
  );
  const tree = await render();
  await tapExport(tree);
  expect(allText(tree)).toContain(en.settings.exportPreparing);

  await act(() => setQueueAccount(account));
  await settle();
  expect(allText(tree)).not.toContain(en.settings.exportPreparing);
  answer();
  await settle();

  expect(share).not.toHaveBeenCalled();
  expect(useToastStore.getState().current).toBeNull();
  expect(allText(tree)).toContain(en.settings.exportTitle);
});

test("the same account's export still opens the share sheet", async () => {
  mockExport.mockResolvedValueOnce({ profile: 'of A' });
  const tree = await render();
  await tapExport(tree);
  expect(share).toHaveBeenCalledTimes(1);
});
