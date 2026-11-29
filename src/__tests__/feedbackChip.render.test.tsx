// PHASE4_ROWS.md row 14a, step 4: the thumbs chip
// (src/components/feedback/FeatureFeedbackChip.tsx). EXECUTES the real
// component and the real throttle; the prompt store is mocked so each test
// sets the loaded state and reads what was saved. The clock is fixed.
import { FeatureFeedbackChip } from '@/components/feedback/FeatureFeedbackChip';
import { loadFeedbackPromptState, saveFeedbackPromptState } from '@/lib/feedback/promptStore';
import { INITIAL_FEEDBACK_PROMPT_STATE, type FeedbackPromptState } from '@/lib/feedback/throttle';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, findAll, renderScreen } from './render/helpers';

jest.mock('@/lib/feedback/promptStore', () => ({
  loadFeedbackPromptState: jest.fn(),
  saveFeedbackPromptState: jest.fn(),
}));

const NOW = Date.UTC(2026, 10, 27, 9, 0, 0);
const DAY = 24 * 60 * 60 * 1000;
const chip = en.feedback.chip;
const load = jest.mocked(loadFeedbackPromptState);
const save = jest.mocked(saveFeedbackPromptState);
const onRate = jest.fn();

const ready = (over: Partial<FeedbackPromptState> = {}): FeedbackPromptState => ({
  ...INITIAL_FEEDBACK_PROMPT_STATE,
  sessionCount: 2,
  ...over,
});

const flush = () => act(async () => new Promise((r) => setImmediate(r)));

const chipFor = (duringAction = false, at = NOW) => (
  <FeatureFeedbackChip use={{ feature: 'barcode_scan', at }} duringAction={duringAction} onRate={onRate} />
);

async function render(state: FeedbackPromptState) {
  load.mockResolvedValue(state);
  const tree = renderScreen(chipFor());
  await flush();
  return tree;
}

/** The pressable button VoiceOver announces with this label. */
const control = (tree: ReturnType<typeof renderScreen>, label: string) =>
  findAll(tree, (p) => p.accessibilityLabel === label && p.accessibilityRole === 'button' && typeof p.onPress === 'function')[0];

async function press(tree: ReturnType<typeof renderScreen>, label: string) {
  await act(async () => {
    (control(tree, label).props.onPress as () => void)();
  });
  await flush();
}

/** The state the chip saved: barcode_scan prompted at NOW. */
const savedPrompt = expect.objectContaining({
  lastPromptAt: NOW,
  lastPromptByFeature: expect.objectContaining({ barcode_scan: NOW }),
});

beforeEach(() => {
  jest.spyOn(Date, 'now').mockReturnValue(NOW);
  save.mockReset().mockResolvedValue(true);
  onRate.mockClear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('shows the question and labelled controls for a feature never prompted', async () => {
  const tree = await render(ready());
  expect(allText(tree)).toContain(`${en.feedback.features.barcode_scan} · ${chip.question}`);
  for (const label of [chip.thumbsUp, chip.thumbsDown, chip.dismiss]) {
    expect(control(tree, label)).toBeDefined();
  }
});

test('hidden when the feature was prompted within 30 days', async () => {
  const tree = await render(ready({ lastPromptByFeature: { barcode_scan: NOW - 29 * DAY } }));
  expect(tree.toJSON()).toBeNull();
});

test('hidden when the user chose not to be asked again', async () => {
  const tree = await render(ready({ dontAskAgain: ['barcode_scan'] }));
  expect(tree.toJSON()).toBeNull();
});

test.each([
  ['up', chip.thumbsUp],
  ['down', chip.thumbsDown],
] as const)('thumb %s saves a prompt record, calls onRate and hides', async (rating, label) => {
  const tree = await render(ready());
  await press(tree, label);
  expect(save).toHaveBeenCalledWith(savedPrompt);
  expect(onRate).toHaveBeenCalledWith(rating);
  expect(tree.toJSON()).toBeNull();
});

test('showing the chip records the prompt once, answered or not', async () => {
  const tree = await render(ready());
  expect(save).toHaveBeenCalledTimes(1);
  expect(save).toHaveBeenCalledWith(savedPrompt);
  await press(tree, chip.thumbsUp);
  expect(save).toHaveBeenCalledTimes(1);
});

test.each([
  ['a first-session user', ready({ sessionCount: 1 })],
  ['another feature asked about within a day', ready({ lastPromptAt: NOW - DAY + 1, lastPromptByFeature: { goals: NOW - DAY + 1 } })],
])('hidden for %s, with no prompt recorded', async (_label, state) => {
  expect((await render(state)).toJSON()).toBeNull();
  expect(save).not.toHaveBeenCalled();
});

test('hidden during an action with no prompt recorded, then shown once it ends', async () => {
  load.mockResolvedValue(ready());
  const tree = renderScreen(chipFor(true));
  await flush();
  expect(tree.toJSON()).toBeNull();
  expect(save).not.toHaveBeenCalled();

  act(() => tree.update(chipFor(false)));
  await flush();
  expect(allText(tree)).toContain(chip.question);
});

test('a new action hides a shown chip for good', async () => {
  const tree = await render(ready());
  load.mockResolvedValue(ready({ lastPromptAt: NOW, lastPromptByFeature: { barcode_scan: NOW } }));
  act(() => tree.update(chipFor(true)));
  await flush();
  expect(tree.toJSON()).toBeNull();
  act(() => tree.update(chipFor(false)));
  await flush();
  expect(tree.toJSON()).toBeNull();
});

test('hidden once the use is ten minutes old', async () => {
  load.mockResolvedValue(ready());
  const tree = renderScreen(chipFor(false, NOW - 10 * 60 * 1000));
  await flush();
  expect(tree.toJSON()).toBeNull();
});

test('close hides without a rating', async () => {
  const tree = await render(ready());
  await press(tree, chip.dismiss);
  expect(onRate).not.toHaveBeenCalled();
  expect(tree.toJSON()).toBeNull();
});

test('a rejected save still calls onRate', async () => {
  save.mockRejectedValue(new Error('storage unavailable'));
  const tree = await render(ready());
  await press(tree, chip.thumbsUp);
  expect(onRate).toHaveBeenCalledWith('up');
});
