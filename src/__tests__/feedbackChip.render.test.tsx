// PHASE4_ROWS.md row 14a, step 4: the thumbs chip
// (src/components/feedback/FeatureFeedbackChip.tsx). EXECUTES the real
// component and the real throttle; the prompt store is mocked so each test
// sets the loaded state and reads what was saved. The clock is fixed.
import { FeatureFeedbackChip } from '@/components/feedback/FeatureFeedbackChip';
import { loadFeedbackPromptState, saveFeedbackPromptState } from '@/lib/feedback/promptStore';
import { INITIAL_FEEDBACK_PROMPT_STATE, recordPrompt, type FeedbackPromptState } from '@/lib/feedback/throttle';
import en from '@/lib/i18n/locales/en.json';
import { useSettingsStore } from '@/lib/settings/store';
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
  onRate.mockReset().mockResolvedValue(true);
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

test('hidden and nothing recorded while Ask me for feedback is off; shown when it is back on', async () => {
  useSettingsStore.setState({ askForFeedback: false });
  const tree = await render(ready());
  expect(tree.toJSON()).toBeNull();
  expect(save).not.toHaveBeenCalled();

  await act(async () => useSettingsStore.setState({ askForFeedback: true }));
  await flush();
  expect(allText(tree)).toContain(`${en.feedback.features.barcode_scan} · ${chip.question}`);
});

test('hidden when the feature was prompted within 30 days', async () => {
  const tree = await render(ready({ lastPromptByFeature: { barcode_scan: NOW - 29 * DAY } }));
  expect(tree.toJSON()).toBeNull();
});

test('hidden when the user chose not to be asked again about it', async () => {
  useSettingsStore.setState({ dontAskAgain: ['barcode_scan'] });
  const tree = await render(ready());
  expect(tree.toJSON()).toBeNull();
  expect(save).not.toHaveBeenCalled();
  useSettingsStore.getState().reset();
});

test('thumb up saves a prompt record, calls onRate and hides', async () => {
  const tree = await render(ready());
  await press(tree, chip.thumbsUp);
  await press(tree, chip.skip);
  expect(save).toHaveBeenCalledWith(savedPrompt);
  expect(onRate.mock.calls).toEqual([['up']]);
  expect(tree.toJSON()).toBeNull();
});

async function typeNote(tree: ReturnType<typeof renderScreen>, text: string) {
  await act(async () => {
    findAll(tree, (p) => p.accessibilityLabel === chip.noteLabel && typeof p.onChangeText === 'function')[0].props.onChangeText(text);
  });
}

describe('thumbs up asks what the user likes', () => {
  async function askWhat() {
    const tree = await render(ready());
    await press(tree, chip.thumbsUp);
    return tree;
  }

  test('opens the step with a note and no reason chips, and sends nothing yet', async () => {
    const tree = await askWhat();
    expect(allText(tree)).toContain(chip.whatDoYouLike);
    expect(allText(tree)).not.toContain(chip.whatWentWrong);
    expect(findAll(tree, (p) => p.accessibilityRole === 'checkbox')).toHaveLength(0);
    expect(control(tree, chip.skip)).toBeDefined();
    expect(onRate).not.toHaveBeenCalled();
  });

  test('Send is disabled while the note is empty or blank', async () => {
    const tree = await askWhat();
    expect(control(tree, chip.send).props.accessibilityState.disabled).toBe(true);
    await typeNote(tree, '   ');
    expect(control(tree, chip.send).props.accessibilityState.disabled).toBe(true);
    await typeNote(tree, 'Fast');
    expect(control(tree, chip.send).props.accessibilityState.disabled).toBe(false);
  });

  test('Send passes up and the trimmed note, and closes the step', async () => {
    const tree = await askWhat();
    await typeNote(tree, '  Scanning is quick  ');
    await press(tree, chip.send);
    expect(onRate.mock.calls).toEqual([['up', 'Scanning is quick']]);
    expect(tree.toJSON()).toBeNull();
  });

  test('Skip passes up with no note, even with a note typed, and closes the step', async () => {
    const tree = await askWhat();
    await typeNote(tree, 'Not sending this');
    await press(tree, chip.skip);
    expect(onRate.mock.calls).toEqual([['up']]);
    expect(tree.toJSON()).toBeNull();
  });

  test('the keyboard for the note does not close the step', async () => {
    const tree = await askWhat();
    await act(async () => tree.update(chipFor(true)));
    await flush();
    expect(allText(tree)).toContain(chip.whatDoYouLike);
  });
});

describe('thumbs down asks what went wrong', () => {
  const { reasons } = chip;

  async function askWhy() {
    const tree = await render(ready());
    await press(tree, chip.thumbsDown);
    return tree;
  }

  const reasonChip = (tree: ReturnType<typeof renderScreen>, label: string) =>
    findAll(tree, (p) => p.accessibilityLabel === label && p.accessibilityRole === 'checkbox' && typeof p.onPress === 'function')[0];

  async function pick(tree: ReturnType<typeof renderScreen>, label: string) {
    await act(async () => {
      (reasonChip(tree, label).props.onPress as () => void)();
    });
  }

  test('shows the step with every reason and sends nothing yet', async () => {
    const tree = await askWhy();
    const text = allText(tree);
    expect(text).toContain(chip.whatWentWrong);
    for (const label of Object.values(reasons)) expect(text).toContain(label);
    expect(onRate).not.toHaveBeenCalled();
    expect(save).toHaveBeenCalledTimes(1);
  });

  test('a reason chip can be selected and tapped again to clear', async () => {
    const tree = await askWhy();
    await pick(tree, reasons.slow);
    expect(reasonChip(tree, reasons.slow).props.accessibilityState).toEqual({ checked: true });
    await pick(tree, reasons.slow);
    expect(reasonChip(tree, reasons.slow).props.accessibilityState).toEqual({ checked: false });
  });

  test('Send waits for a reason or a note', async () => {
    const tree = await askWhy();
    expect(control(tree, chip.send).props.accessibilityState.disabled).toBe(true);
    await pick(tree, reasons.wrong);
    expect(control(tree, chip.send).props.accessibilityState.disabled).toBe(false);
  });

  test.each([
    ['reasons only', [reasons.slow, reasons.wrong], '', `${reasons.wrong}, ${reasons.slow}`],
    ['a note only', [], '  The scan took ages  ', 'The scan took ages'],
    ['reasons and a note', [reasons.confusing], 'Could not find the button', `${reasons.confusing}\nCould not find the button`],
  ])('Send with %s sends down with that note, and hides', async (_label, picked, text, note) => {
    const tree = await askWhy();
    for (const label of picked) await pick(tree, label);
    await typeNote(tree, text);
    await press(tree, chip.send);
    expect(onRate.mock.calls).toEqual([['down', note]]);
    expect(tree.toJSON()).toBeNull();
  });

  test('Skip sends down with no note, even with reasons picked', async () => {
    const tree = await askWhy();
    await pick(tree, reasons.missing);
    await press(tree, chip.skip);
    expect(onRate.mock.calls).toEqual([['down']]);
    expect(tree.toJSON()).toBeNull();
  });

  test('the keyboard for the note does not close the step', async () => {
    const tree = await askWhy();
    await act(async () => tree.update(chipFor(true)));
    await flush();
    expect(allText(tree)).toContain(chip.whatWentWrong);
  });

  test('a Send that did not go gives the prompt back', async () => {
    onRate.mockResolvedValueOnce(false);
    const stored = ready();
    load.mockResolvedValue(stored);
    save.mockImplementation(async (next) => {
      load.mockResolvedValue(next);
      return true;
    });
    const tree = renderScreen(chipFor());
    await flush();
    await press(tree, chip.thumbsDown);
    await pick(tree, reasons.slow);
    await press(tree, chip.send);
    expect(save).toHaveBeenLastCalledWith(stored);
  });
});

test('showing the chip records the prompt once, answered or not', async () => {
  const tree = await render(ready());
  expect(save).toHaveBeenCalledTimes(1);
  expect(save).toHaveBeenCalledWith(savedPrompt);
  await press(tree, chip.thumbsUp);
  await press(tree, chip.skip);
  expect(save).toHaveBeenCalledTimes(1);
});

test('a prompt time a year ahead on another feature, from a clock set back, is saved as the current time', async () => {
  const tree = await render(ready({ lastPromptByFeature: { export: NOW + 365 * DAY } }));
  await press(tree, chip.thumbsUp);
  await press(tree, chip.skip);
  expect(save).toHaveBeenCalledTimes(1);
  expect(save).toHaveBeenCalledWith({ ...ready(), lastPromptAt: NOW, lastPromptByFeature: { export: NOW, barcode_scan: NOW } });
});

test('a rating not sent puts back a prompt time a year ahead as the current time', async () => {
  onRate.mockResolvedValueOnce(false);
  const stored = ready({ lastPromptByFeature: { export: NOW + 365 * DAY } });
  load.mockResolvedValue(stored);
  save.mockImplementation(async (next) => {
    load.mockResolvedValue(next);
    return true;
  });
  const tree = renderScreen(chipFor());
  await flush();
  await press(tree, chip.thumbsUp);
  await press(tree, chip.skip);
  expect(save).toHaveBeenCalledTimes(2);
  expect(save).toHaveBeenLastCalledWith({ ...stored, lastPromptByFeature: { export: NOW } });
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
  await press(tree, chip.skip);
  expect(onRate).toHaveBeenCalledWith('up');
});

describe('the prompt record after a rating', () => {
  const EARLIER = ready({
    sessionCount: 5,
    lastPromptAt: NOW - 40 * DAY,
    lastPromptByFeature: { barcode_scan: NOW - 40 * DAY, goals: NOW - 60 * DAY },
  });
  let stored: FeedbackPromptState;

  async function renderStored() {
    stored = EARLIER;
    load.mockImplementation(async () => stored);
    save.mockImplementation(async (next) => {
      stored = next;
      return true;
    });
    const tree = renderScreen(chipFor());
    await flush();
    expect(stored).toEqual(recordPrompt(EARLIER, 'barcode_scan', NOW));
    return tree;
  }

  /** Whether the chip asks again once an action, such as the error toast, is over. */
  async function asksAgain(tree: ReturnType<typeof renderScreen>) {
    for (const duringAction of [true, false]) {
      act(() => tree.update(chipFor(duringAction)));
      await flush();
    }
    return allText(tree).includes(chip.question);
  }

  test('sent: kept, and the chip does not ask again', async () => {
    const tree = await renderStored();
    await press(tree, chip.thumbsUp);
    await press(tree, chip.skip);
    expect(stored).toEqual(recordPrompt(EARLIER, 'barcode_scan', NOW));
    expect(await asksAgain(tree)).toBe(false);
  });

  test('not sent: released, and a retry that sends is recorded', async () => {
    onRate.mockResolvedValueOnce(false);
    const tree = await renderStored();
    await press(tree, chip.thumbsUp);
    await press(tree, chip.skip);
    expect(tree.toJSON()).toBeNull();
    expect(stored).toEqual(EARLIER);

    expect(await asksAgain(tree)).toBe(true);
    await press(tree, chip.thumbsUp);
    await press(tree, chip.skip);
    expect(onRate.mock.calls).toEqual([['up'], ['up']]);
    expect(stored).toEqual(recordPrompt(EARLIER, 'barcode_scan', NOW));
    expect(await asksAgain(tree)).toBe(false);
  });

  test('not sent, with a launch counted meanwhile: released, and the launch count kept', async () => {
    onRate.mockImplementationOnce(async () => {
      stored = { ...stored, sessionCount: 6 };
      return false;
    });
    const tree = await renderStored();
    await press(tree, chip.thumbsUp);
    await press(tree, chip.skip);
    expect(stored).toEqual({ ...EARLIER, sessionCount: 6 });
  });

  test.each([
    ['this feature', 'barcode_scan'],
    ['another feature', 'goals'],
  ] as const)('not sent, with %s prompted meanwhile: that record is left alone', async (_label, feature) => {
    const newer = recordPrompt(recordPrompt(EARLIER, 'barcode_scan', NOW), feature, NOW + 1);
    onRate.mockImplementationOnce(async () => {
      stored = newer;
      return false;
    });
    const tree = await renderStored();
    await press(tree, chip.thumbsUp);
    await press(tree, chip.skip);
    expect(stored).toBe(newer);
    expect(await asksAgain(tree)).toBe(false);
  });

  test('a rejected send: kept, and the chip stays hidden', async () => {
    onRate.mockRejectedValueOnce(new Error('unexpected'));
    const tree = await renderStored();
    await press(tree, chip.thumbsUp);
    await press(tree, chip.skip);
    expect(stored).toEqual(recordPrompt(EARLIER, 'barcode_scan', NOW));
    expect(await asksAgain(tree)).toBe(false);
  });

  test('a release that cannot be stored throws nothing', async () => {
    onRate.mockResolvedValueOnce(false);
    const tree = await renderStored();
    save.mockRejectedValueOnce(new Error('storage unavailable'));
    await press(tree, chip.thumbsUp);
    await press(tree, chip.skip);
    expect(tree.toJSON()).toBeNull();
    expect(stored).toEqual(recordPrompt(EARLIER, 'barcode_scan', NOW));
  });
});
