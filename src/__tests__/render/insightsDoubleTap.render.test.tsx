// AI hub (src/app/insights.tsx), the two Ask Lume entries. Row 31 round 286: both pushed
// /ai-query on every tap, so a double tap opened Ask Lume twice. They now push once per visit.
import { router } from 'expo-router';
import type { ReactTestInstance } from 'react-test-renderer';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import InsightsScreen from '@/app/insights';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonList: () => null,
}));

jest.mock('@/lib/ai/consent', () => ({
  hasAiConsent: jest.fn(() => Promise.resolve(true)),
}));

// A built brain, so its card shows its own Ask Lume link beside the standalone entry.
jest.mock('@/lib/data/aiBrain', () => ({
  useInsights: () => ({ insights: [], anomalies: [], loading: false, isError: false, dismiss: jest.fn(), refetch: jest.fn() }),
  useBrainProfile: () => ({
    profile: {
      typical_daily_calories: null,
      typical_macros: null,
      goal_adherence_score: null,
      eating_patterns: null,
      gym_patterns: null,
      scan_accuracy_profile: null,
      last_rebuilt: null,
    },
    loading: false,
    notEnoughData: false,
    isError: false,
    refetch: jest.fn(),
  }),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

/** A real tap on each Ask Lume entry, in screen order: the brain card's link, then the
 *  standalone card. An entry can nest more than one labelled host, so only the outermost
 *  of each is tapped. */
async function askLumeTaps(): Promise<(() => void)[]> {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <InsightsScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  const hosts = findAll(tree, (p) => p.accessibilityLabel === en.insights.askLume && typeof p.onClick === 'function');
  const isInside = (node: ReactTestInstance, outer: ReactTestInstance) => {
    for (let up = node.parent; up; up = up.parent) if (up === outer) return true;
    return false;
  };
  return hosts
    .filter((host) => !hosts.some((outer) => isInside(host, outer)))
    .map((host) => () => (host.props.onClick as (e: object) => void)({}));
}

test('a double tap on the Ask Lume card opens Ask Lume once', async () => {
  const [, card] = await askLumeTaps();
  await act(async () => {
    card();
    card();
  });
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/ai-query');
});

test('a tap on each Ask Lume entry in the same moment opens Ask Lume once', async () => {
  const taps = await askLumeTaps();
  expect(taps).toHaveLength(2);
  await act(async () => {
    for (const tap of taps) tap();
  });
  expect(router.push).toHaveBeenCalledTimes(1);
});
