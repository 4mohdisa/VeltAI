// Round 487: the thumbs-down follow-up (src/components/feedback/FeatureFeedbackChip.tsx) lets
// the user pick several reasons. Two reason chips tapped before the step drew again both
// started from the same list, so the second tap dropped the first. Both now go in the note.
// The prompt store is mocked, as in feedbackRatingChipHold.render.test.tsx.
import { FeatureFeedbackChip } from '@/components/feedback/FeatureFeedbackChip';
import { loadFeedbackPromptState, saveFeedbackPromptState } from '@/lib/feedback/promptStore';
import { INITIAL_FEEDBACK_PROMPT_STATE } from '@/lib/feedback/throttle';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('@/lib/feedback/promptStore', () => ({
  loadFeedbackPromptState: jest.fn(),
  saveFeedbackPromptState: jest.fn(),
}));

const { chip } = en.feedback;
const flush = () => act(async () => new Promise((r) => setImmediate(r)));

afterEach(unmountAll);

test('two reason taps before the next draw are both kept and both sent', async () => {
  jest.mocked(loadFeedbackPromptState).mockResolvedValue({ ...INITIAL_FEEDBACK_PROMPT_STATE, sessionCount: 2 });
  jest.mocked(saveFeedbackPromptState).mockResolvedValue(true);
  const onRate = jest.fn().mockResolvedValue(true);
  const tree = renderScreen(
    <FeatureFeedbackChip use={{ feature: 'barcode_scan', at: Date.now() }} duringAction={false} onRate={onRate} />,
  );
  await flush();
  await act(async () => {
    findAll(tree, (p) => p.accessibilityLabel === chip.thumbsDown)[0].props.onPress();
  });

  const reason = (label: string) =>
    findAll(tree, (p) => p.accessibilityLabel === label && p.accessibilityRole === 'checkbox')[0];
  const [slow, wrong] = [reason(chip.reasons.slow), reason(chip.reasons.wrong)].map((c) => c.props.onPress as () => void);
  await act(async () => {
    slow();
    wrong();
  });

  expect(reason(chip.reasons.slow).props.accessibilityState).toEqual({ checked: true });
  expect(reason(chip.reasons.wrong).props.accessibilityState).toEqual({ checked: true });
  await act(async () => {
    (buttonWithTitle(tree, chip.send)!.props.onPress as () => void)();
  });
  expect(onRate).toHaveBeenCalledWith('down', `${chip.reasons.wrong}, ${chip.reasons.slow}`);
});
