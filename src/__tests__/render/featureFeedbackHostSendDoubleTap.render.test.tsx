// PHASE4_ROWS.md row 31: the feedback chip above the tab bar
// (src/components/feedback/FeatureFeedbackChip.tsx, posted by FeatureFeedbackHost.tsx)
// hides itself only on the next render, so a second thumb tap in the same frame reaches
// the handler too. It must not post the rating twice or show two toasts.
import { usePathname } from 'expo-router';

import { FeatureFeedbackHost } from '@/components/feedback/FeatureFeedbackHost';
import { useToastStore } from '@/components/display/toastStore';
import { api } from '@/lib/api';
import { loadFeedbackPromptState, saveFeedbackPromptState } from '@/lib/feedback/promptStore';
import { recordFeatureUse, useFeatureUse } from '@/lib/feedback/featureUse';
import { INITIAL_FEEDBACK_PROMPT_STATE } from '@/lib/feedback/throttle';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests, setQueueAccount } from '@/lib/offline/queue';
import { act, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('expo-router', () => ({ router: {}, usePathname: jest.fn() }));
jest.mock('@/lib/feedback/promptStore', () => ({
  loadFeedbackPromptState: jest.fn(),
  saveFeedbackPromptState: jest.fn(),
}));

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

let held: (() => void)[] = [];
const answerAll = async () => {
  held.splice(0).forEach((answer) => answer());
  await settle();
  await settle();
};

beforeEach(async () => {
  await __resetForTests();
  await setQueueAccount('user-a');
  jest.mocked(usePathname).mockReturnValue('/food');
  jest.mocked(loadFeedbackPromptState).mockReset().mockResolvedValue({ ...INITIAL_FEEDBACK_PROMPT_STATE, sessionCount: 2 });
  jest.mocked(saveFeedbackPromptState).mockReset().mockResolvedValue(true);
  useFeatureUse.getState().reset();
  useToastStore.getState().dismiss();
  held = [];
  jest.spyOn(api.feedback, 'post').mockImplementation(() => new Promise((resolve) => held.push(() => resolve({ id: 'fb_1' }))));
});

afterEach(async () => {
  await answerAll();
  unmountAll();
  jest.restoreAllMocks();
  await act(() => setQueueAccount(null));
});

test('two thumb taps in the same frame post the rating once, with one toast', async () => {
  recordFeatureUse('food_logging');
  const tree = renderScreen(<FeatureFeedbackHost bottom={90} menuOpen={false} />);
  await settle();

  const toasts: string[] = [];
  const stop = useToastStore.subscribe((s, prev) => {
    if (s.current && s.current !== prev.current) toasts.push(s.current.message);
  });
  act(() => (findAll(tree, (p) => p.accessibilityLabel === en.feedback.chip.thumbsUp && typeof p.onPress === 'function')[0].props.onPress as () => void)());
  const skip = findAll(tree, (p) => p.accessibilityLabel === en.feedback.chip.skip && typeof p.onPress === 'function')[0];
  const press = skip.props.onPress as () => void;
  act(() => {
    press();
    press();
  });
  expect(api.feedback.post).toHaveBeenCalledTimes(1);

  await answerAll();
  stop();
  expect(toasts).toEqual([en.feedback.rating.sent]);
});
