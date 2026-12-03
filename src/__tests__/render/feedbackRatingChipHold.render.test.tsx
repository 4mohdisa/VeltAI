// PHASE4_ROWS.md row 31: a rating sent from Help and feedback holds back only the
// feature rated, not the day's prompt, so the thumbs chip can still ask about
// another feature; the chip itself still asks at most once a day. EXECUTES the
// real screen, the real chip and the real throttle under a fixed clock; the API
// and the prompt store are mocked, and what one saves is what the next loads.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FeedbackScreen from '@/app/profile/feedback';
import { FeatureFeedbackChip } from '@/components/feedback/FeatureFeedbackChip';
import type { FeatureKey } from '@/lib/feedback/features';
import { loadFeedbackPromptState, saveFeedbackPromptState } from '@/lib/feedback/promptStore';
import { INITIAL_FEEDBACK_PROMPT_STATE, type FeedbackPromptState } from '@/lib/feedback/throttle';
import { __resetForTests, setQueueAccount } from '@/lib/offline/queue';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('@/lib/api', () => ({
  api: {
    feedback: { post: jest.fn().mockResolvedValue({ id: 'fb_1' }), list: jest.fn().mockResolvedValue([]) },
    analytics: { events: jest.fn().mockResolvedValue({ accepted: 1 }) },
  },
}));

jest.mock('@/components/display/LoadingSkeleton', () => ({ SkeletonList: () => null }));

jest.mock('@/lib/appVersion', () => ({ VERSION_LABEL: '1.4.0 (12)' }));

jest.mock('expo-device', () => ({ modelName: 'iPhone 16 Pro' }));

jest.mock('@/lib/feedback/promptStore', () => ({
  loadFeedbackPromptState: jest.fn(),
  saveFeedbackPromptState: jest.fn(),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const NOW = Date.UTC(2026, 11, 4, 9, 0, 0);
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const load = jest.mocked(loadFeedbackPromptState);
const save = jest.mocked(saveFeedbackPromptState);

let stored: FeedbackPromptState;

beforeEach(async () => {
  await __resetForTests();
  await setQueueAccount('user-a');
  stored = { ...INITIAL_FEEDBACK_PROMPT_STATE, sessionCount: 2 };
  load.mockReset().mockImplementation(async () => stored);
  save.mockReset().mockImplementation(async (next) => {
    stored = next;
    return true;
  });
});

afterEach(() => {
  unmountAll();
  jest.restoreAllMocks();
});

const flush = () => act(async () => new Promise((r) => setImmediate(r)));
const at = (time: number) => jest.spyOn(Date, 'now').mockReturnValue(time);

async function press(tree: ReturnType<typeof renderScreen>, label: string, role: string) {
  await act(async () => {
    findAll(tree, (p) => p.accessibilityLabel === label && p.accessibilityRole === role)[0].props.onPress();
  });
  await flush();
}

async function rateGoalsFromHelp() {
  at(NOW);
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FeedbackScreen />
    </SafeAreaProvider>,
  );
  await flush();
  await press(tree, en.feedback.features.goals, 'checkbox');
  await press(tree, en.feedback.rating.up, 'button');
  await press(tree, en.feedback.rating.send, 'button');
  unmountAll();
}

async function chipShows(feature: FeatureKey, time: number) {
  at(time);
  const tree = renderScreen(
    <FeatureFeedbackChip use={{ feature, at: time }} duringAction={false} onRate={jest.fn()} />,
  );
  await flush();
  const shown = tree.toJSON() !== null;
  unmountAll();
  return shown;
}

test('after a Help screen rating, the chip still asks about another feature', async () => {
  await rateGoalsFromHelp();
  expect(stored.lastPromptByFeature).toEqual({ goals: NOW });

  expect(await chipShows('barcode_scan', NOW + HOUR)).toBe(true);
});

test('after a Help screen rating, the chip asks at most once a day, and again on a later day', async () => {
  await rateGoalsFromHelp();

  expect(await chipShows('barcode_scan', NOW + DAY)).toBe(true);
  expect(await chipShows('streaks', NOW + DAY + HOUR)).toBe(false);
  expect(await chipShows('streaks', NOW + 2 * DAY)).toBe(true);
});

test('the rated feature itself stays held back by its own wait', async () => {
  await rateGoalsFromHelp();

  expect(await chipShows('goals', NOW + DAY)).toBe(false);
});
