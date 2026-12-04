// PHASE4_ROWS.md row 31: the Privacy screen's Export (src/app/profile/privacy.tsx). Two taps
// in the same frame export once; once that export has answered, the next tap exports again.
// Same shape as exportDoubleTap.render.test.tsx, with privacyExportAccount.render.test.tsx's
// mocks for this screen's consent read.
// Round 1072: with A's export still open, B signs in directly and B's Export tap exports for B.
import { Share } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import PrivacyScreen from '@/app/profile/privacy';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, findAll, renderScreen } from './helpers';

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

const EXPORT = { exported_for: 'user_1', food_logs: [{ food_name: 'Oats' }] };

// Export runs only for a signed in account.
beforeEach(() => setQueueAccount('user-a'));

afterEach(async () => {
  jest.restoreAllMocks();
  await setQueueAccount(null);
});

test('Export exports once for two taps in the same frame, and again after it answers', async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <PrivacyScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.dismissedAction });
  let answer: () => void = () => undefined;
  mockExport
    .mockReset()
    .mockResolvedValue(EXPORT)
    .mockReturnValueOnce(new Promise((resolve) => (answer = () => resolve(EXPORT))));
  // The row reads "Preparing…" while an export is open, so find it while it reads its title.
  const exportPress = () =>
    findAll(tree, (p) => p.accessibilityRole === 'button' && p.accessibilityLabel === en.settings.exportTitle)[0].props
      .onPress as () => void;

  const press = exportPress();
  act(() => {
    press();
    press();
  });
  expect(mockExport).toHaveBeenCalledTimes(1);

  await act(async () => answer());
  await act(async () => exportPress()());
  expect(mockExport).toHaveBeenCalledTimes(2);
});

test("B's Export exports while A's export is still open after B signs in directly", async () => {
  await setQueueAccount('user-a');
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <PrivacyScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.dismissedAction });
  let answerA: () => void = () => undefined;
  mockExport
    .mockReset()
    .mockResolvedValue(EXPORT)
    .mockReturnValueOnce(new Promise((resolve) => (answerA = () => resolve(EXPORT))));
  const exportPress = () =>
    findAll(tree, (p) => p.accessibilityRole === 'button' && p.accessibilityLabel === en.settings.exportTitle)[0].props
      .onPress as () => void;

  // Not awaited: A's export is held.
  act(() => exportPress()());
  expect(mockExport).toHaveBeenCalledTimes(1);

  await act(() => setQueueAccount('user-b'));
  await act(async () => exportPress()());
  expect(mockExport).toHaveBeenCalledTimes(2);

  await act(async () => answerA());
});
