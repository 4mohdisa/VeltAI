// Row 31: a quick second tap on a Gym tab row reads the same screen and used to push its
// screen twice. One push goes through per visit to the tab.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GymLogScreen from '@/app/(tabs)/gym';
import { useGymStore } from '@/lib/data/gymStore';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonList: () => null,
}));

// Without metrics the provider renders nothing until it measures, which never happens here.
const METRICS: Metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

const json = (data: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => ({ data, error: null }) });

test('a double tap on Session history opens it once', async () => {
  useGymStore.getState().reset();
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(() => json(null));
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GymLogScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  jest.mocked(router.push).mockClear();

  const [row] = findAll(
    tree,
    (p) => typeof p.accessibilityLabel === 'string' && p.accessibilityLabel.startsWith(en.gym.sessionHistory) && typeof p.onPress === 'function',
  );
  act(() => {
    (row.props.onPress as () => void)();
    (row.props.onPress as () => void)();
  });
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/gym/history');
});
