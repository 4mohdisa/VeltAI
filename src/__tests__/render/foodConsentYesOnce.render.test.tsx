// PHASE4_ROWS.md row 31, round 883: one yes on the AI consent screen, with the Food tab
// mounted, sends the consent to the server once. The Food tab asks for consent again when
// it changes, and that ask must not send it a second time. Real screens, consent record
// and queue; useInsights and the consent requests are mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodLogScreen from '@/app/(tabs)/food';
import AiConsentScreen from '@/app/ai-consent';
import { __resetAiConsentCache, AI_CONSENT_KEY } from '@/lib/ai/consent';
import { api } from '@/lib/api';
import en from '@/lib/i18n/locales/en.json';
import { useInsights } from '@/lib/data/aiBrain';
import { setQueueAccount } from '@/lib/offline/queue';
import * as storage from '@/lib/storage/secureStore';
import { act, buttonWithTitle, renderScreen, unmountAll } from './helpers';

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonList: () => null,
}));

jest.mock('@/lib/data/aiBrain', () => ({ useInsights: jest.fn() }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const settle = (change: () => unknown = () => undefined) =>
  act(async () => {
    await change();
    await new Promise((r) => setImmediate(r));
  });

beforeEach(async () => {
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(() =>
    Promise.resolve({ ok: true, status: 200, json: async () => ({ data: [], error: null }) }),
  );
  jest.spyOn(api.ai, 'setConsent').mockResolvedValue({ consented: true });
  (useInsights as jest.Mock).mockReturnValue({ insights: [], anomalies: [], loading: false, isError: false, dismiss: jest.fn() });
  await setQueueAccount('user-a');
  await storage.deleteItem(AI_CONSENT_KEY);
  __resetAiConsentCache();
});

afterEach(async () => {
  unmountAll();
  jest.restoreAllMocks();
  await storage.deleteItem(AI_CONSENT_KEY);
  await setQueueAccount(null);
});

test('one yes on the consent screen sends the consent once, with the Food tab mounted', async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodLogScreen />
      <AiConsentScreen />
    </SafeAreaProvider>,
  );
  await settle();
  expect(api.ai.setConsent).not.toHaveBeenCalled();

  await settle(buttonWithTitle(tree, en.aiConsent.screen.accept)!.props.onPress as () => void);
  expect(api.ai.setConsent).toHaveBeenCalledTimes(1);
});
