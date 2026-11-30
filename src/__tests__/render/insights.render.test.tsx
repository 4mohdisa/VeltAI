// AI hub screen — gated behind one-time AI consent, then shows the brain
// profile, the Ask Lume entry, and the insights/anomalies feed (or an empty or
// error state). The brain is read once, for the card and the feed's empty state. This EXECUTES the screen; it is not a source-text grep.
import { router } from 'expo-router';

import InsightsScreen from '@/app/insights';
import { hasAiConsent } from '@/lib/ai/consent';
import { api } from '@/lib/api';
import en from '@/lib/i18n/locales/en.json';
import { BrainProfileCard } from '@/components/ai';
import { ErrorState } from '@/components/display';
import { useBrainProfile, useInsights } from '@/lib/data/aiBrain';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import { act, allText, buttonWithTitle, renderScreen } from './helpers';

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonList: () => null,
}));

jest.mock('@/lib/ai/consent', () => ({
  hasAiConsent: jest.fn(() => Promise.resolve(true)),
}));

jest.mock('@/lib/data/aiBrain', () => ({
  useInsights: jest.fn(() => ({ insights: [], anomalies: [], loading: false, isError: false, dismiss: jest.fn() })),
  useBrainProfile: jest.fn(() => ({ profile: null, loading: false, notEnoughData: true })),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const FEED = { insights: [], anomalies: [], loading: false, isError: false, dismiss: jest.fn(), refetch: jest.fn() };
const BRAIN = { profile: null, loading: false, notEnoughData: true, isError: false, refetch: jest.fn() };

const PROFILE = {
  typical_daily_calories: null,
  typical_macros: null,
  goal_adherence_score: null,
  eating_patterns: null,
  gym_patterns: null,
  scan_accuracy_profile: null,
  last_rebuilt: null,
};

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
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

test('renders the learning empty state once AI consent is granted', async () => {
  const tree = await render();

  const text = allText(tree);
  expect(text).toContain('Lume is learning');
  expect(text).toContain('Log food and workouts for a few days and your personalised insights will appear here.');
});

test('without consent, the consent screen replaces this one and no feed request is made', async () => {
  (hasAiConsent as jest.Mock).mockResolvedValueOnce(false);
  (useInsights as jest.Mock).mockClear();
  const tree = await render();

  expect(router.replace).toHaveBeenCalledWith('/ai-consent?from=%2Finsights');
  expect(useInsights).not.toHaveBeenCalled();
  expect(allText(tree)).not.toContain('Lume is learning');
});

describe('reads that fail', () => {
  beforeEach(() => {
    FEED.refetch.mockClear();
    BRAIN.refetch.mockClear();
  });
  afterEach(() => {
    jest.mocked(useInsights).mockReturnValue(FEED);
    jest.mocked(useBrainProfile).mockReturnValue(BRAIN);
  });

  async function renderWith(feed: Partial<typeof FEED>, brain: Partial<typeof BRAIN>) {
    jest.mocked(useInsights).mockReturnValue({ ...FEED, ...feed });
    jest.mocked(useBrainProfile).mockReturnValue({ ...BRAIN, ...brain });
    return render();
  }
  type Tree = Awaited<ReturnType<typeof render>>;
  const errors = (tree: Tree) => tree.root.findAllByType(ErrorState);
  const pressRetry = (tree: Tree) => act(() => (buttonWithTitle(tree, en.errorState.retry)?.props.onPress as () => void)());

  test('the brain: the card error, and no learning state under it', async () => {
    const tree = await renderWith({}, { isError: true });
    expect(errors(tree)).toHaveLength(1);
    expect(allText(tree)).toContain(en.insights.brainProfile.title);
    expect(allText(tree)).not.toContain(en.insights.learningTitle);
    expect(allText(tree)).toContain(en.insights.emptyTitle);
    pressRetry(tree);
    expect(BRAIN.refetch).toHaveBeenCalledTimes(1);
    expect(FEED.refetch).not.toHaveBeenCalled();
  });

  test('the feed: its error under the card, and Retry reads only the feed', async () => {
    const tree = await renderWith({ isError: true }, {});
    expect(errors(tree)).toHaveLength(1);
    expect(allText(tree)).toContain(en.insights.brainProfile.learningTitle);
    pressRetry(tree);
    expect(FEED.refetch).toHaveBeenCalledTimes(1);
    expect(BRAIN.refetch).not.toHaveBeenCalled();
  });

  test('both: one error, with no card, and Retry reads both', async () => {
    const tree = await renderWith({ isError: true }, { isError: true });
    expect(errors(tree)).toHaveLength(1);
    expect(allText(tree)).not.toContain(en.insights.brainProfile.title);
    expect(allText(tree)).toContain(en.insights.askLume);
    pressRetry(tree);
    expect(FEED.refetch).toHaveBeenCalledTimes(1);
    expect(BRAIN.refetch).toHaveBeenCalledTimes(1);
  });

  test.each([
    ['the brain', { isError: true }, { isError: true, loading: true }, 1],
    ['the feed', { isError: true, loading: true }, { isError: true }, 1],
    ['both', { isError: true, loading: true }, { isError: true, loading: true }, 0],
  ])('both failed, %s reading again: only a read that is over shows an error, and the card stays', async (_label, feed, brain, shown) => {
    const tree = await renderWith(feed, brain);
    expect(errors(tree)).toHaveLength(shown);
    expect(tree.root.findAllByType(BrainProfileCard)).toHaveLength(1);
  });
});

test('the brain is read once per mount, and the card Retry refreshes the learning state too', async () => {
  const actual = jest.requireActual<typeof import('@/lib/data/aiBrain')>('@/lib/data/aiBrain');
  jest.mocked(useBrainProfile).mockImplementation(actual.useBrainProfile);
  const getProfile = jest
    .spyOn(api.ai, 'getProfile')
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ ...PROFILE, not_enough_data: true });
  const tree = await render();
  expect(getProfile).toHaveBeenCalledTimes(1);
  expect(allText(tree)).not.toContain(en.insights.learningTitle);

  act(() => (buttonWithTitle(tree, en.errorState.retry)?.props.onPress as () => void)());
  await settle();
  expect(getProfile).toHaveBeenCalledTimes(2);
  expect(tree.root.findAllByType(ErrorState)).toHaveLength(0);
  expect(allText(tree)).toContain(en.insights.learningTitle);
});
