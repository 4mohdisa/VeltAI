// Row 39: Log weight on the Goals screen (src/app/profile/goals.tsx). One number in
// the user's weight unit, saved with POST /api/body-weight. Idle, saving, saved and error.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GoalsScreen from '@/app/profile/goals';
import { useToastStore } from '@/components/display/toastStore';
import { useUserStore } from '@/lib/data/userStore';
import * as weighIns from '@/lib/data/weighIns';
import { isoDate } from '@/lib/date/localDate';
import en from '@/lib/i18n/locales/en.json';
import es from '@/lib/i18n/locales/es.json';
import fr from '@/lib/i18n/locales/fr.json';
import { useSettingsStore } from '@/lib/settings/store';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, allText, buttonWithTitle, findAll, renderScreen } from './helpers';

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

type Init = { method?: string; body?: string };
const json = (data: unknown, status = 200) =>
  Promise.resolve({ ok: status < 300, status, json: async () => ({ data, error: status < 300 ? null : 'error' }) });

let posts: Record<string, unknown>[];
let postStatus: number;
// A held POST stays open until answered, so the saving state can be read.
let held: (() => void)[];
let hold: boolean;
const mockFetch = jest.fn((url: string, init?: Init) => {
  if (url.includes('/api/body-weight') && init?.method === 'POST') {
    const body = JSON.parse(init.body ?? '{}') as Record<string, unknown>;
    posts.push(body);
    const answer = () => (postStatus < 300 ? json({ id: 'w1', ...body }, 201) : json(null, postStatus));
    return hold ? new Promise((resolve) => held.push(() => resolve(answer()))) : answer();
  }
  return json({});
});

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

const render = () =>
  renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GoalsScreen />
    </SafeAreaProvider>,
  );
type Tree = ReturnType<typeof render>;

const press = async (tree: Tree, title: string) => {
  await act(async () => {
    (buttonWithTitle(tree, title)!.props.onPress as () => void)();
  });
  await settle();
};
const field = (tree: Tree, label: string) =>
  findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onChangeText === 'function')[0];
const type = (tree: Tree, label: string, text: string) =>
  act(() => (field(tree, label).props.onChangeText as (v: string) => void)(text));

const KG = en.onboarding.measurements.weightKgA11y;
const LB = en.onboarding.measurements.weightLbA11y;
const NOTE = en.goals.logWeight.noteLabel;

const openEntry = async (tree: Tree) => {
  await settle();
  await press(tree, en.goals.logWeight.action);
};

beforeEach(() => {
  posts = [];
  postStatus = 201;
  held = [];
  hold = false;
  mockFetch.mockClear();
  (globalThis as unknown as { fetch: unknown }).fetch = mockFetch;
  useSettingsStore.getState().reset();
  useUserStore.getState().resetProfile();
  useToastStore.getState().dismiss();
  useOnboardingStore.getState().reset();
});

afterEach(async () => {
  held.splice(0).forEach((answer) => answer());
  await settle();
});

test('idle: the entry is closed until Log weight is pressed, then shows one kg field', async () => {
  const tree = render();
  await settle();
  expect(field(tree, KG)).toBeUndefined();

  await press(tree, en.goals.logWeight.action);

  expect(field(tree, KG).props.keyboardType).toBe('decimal-pad');
  expect(buttonWithTitle(tree, en.common.save)).toBeDefined();
  expect(posts).toHaveLength(0);
});

test('idle: the field follows the lb preference', async () => {
  useSettingsStore.getState().setUnit('weight', 'lb');
  const tree = render();
  await openEntry(tree);

  expect(field(tree, LB)).toBeDefined();
  expect(field(tree, KG)).toBeUndefined();
});

const RANGE_KG = 'Enter a weight between 30 and 300 kg';
const RANGE_LB = 'Enter a weight between 66 and 661 lb';

test.each([
  ['', 'kg', en.onboarding.measurements.weightRequired],
  ['   ', 'kg', en.onboarding.measurements.weightRequired],
  ['70abc', 'kg', RANGE_KG],
  ['0', 'kg', RANGE_KG],
  ['-70', 'kg', RANGE_KG],
  ['301', 'kg', RANGE_KG],
  ['', 'lb', en.onboarding.measurements.weightRequired],
  ['0', 'lb', RANGE_LB],
  ['65', 'lb', RANGE_LB],
  ['662', 'lb', RANGE_LB],
] as const)('refused: %p in %s is not sent and the reason shows under the field', async (text, unit, reason) => {
  useSettingsStore.getState().setUnit('weight', unit);
  const tree = render();
  await openEntry(tree);
  type(tree, unit === 'kg' ? KG : LB, text);
  await press(tree, en.common.save);

  expect(posts).toHaveLength(0);
  expect(allText(tree)).toContain(reason);
});

test('saving: Save is disabled while the request is open, and a second press sends nothing', async () => {
  hold = true;
  const tree = render();
  await openEntry(tree);
  type(tree, KG, '82.5');
  await press(tree, en.common.save);

  expect(buttonWithTitle(tree, en.common.save)!.props.loading).toBe(true);
  expect(buttonWithTitle(tree, en.common.cancel)!.props.disabled).toBe(true);
  await press(tree, en.common.save);
  expect(posts).toHaveLength(1);
});

test('saved: today\'s weight is posted in the typed unit, the entry closes and the confirmation shows', async () => {
  useSettingsStore.getState().setUnit('weight', 'lb');
  const tree = render();
  await openEntry(tree);
  type(tree, LB, '154,3');
  await press(tree, en.common.save);

  expect(posts).toEqual([{ date: isoDate(), weight: 154.3, unit: 'lb' }]);
  expect(field(tree, LB)).toBeUndefined();
  expect(buttonWithTitle(tree, en.goals.logWeight.action)).toBeDefined();
  expect(useToastStore.getState().current?.message).toBe(en.goals.logWeight.saved);
});

test('saved: the weights are read once more, and a failed save reads nothing', async () => {
  const reads = () => mockFetch.mock.calls.filter(([url, init]) => url.includes('/api/body-weight') && init?.method !== 'POST').length;
  const tree = render();
  await openEntry(tree);
  expect(reads()).toBe(1);

  postStatus = 400;
  type(tree, KG, '70');
  await press(tree, en.common.save);
  expect(reads()).toBe(1);

  postStatus = 201;
  await press(tree, en.common.save);
  expect(reads()).toBe(2);
});

test('saved: the save goes through saveWeighIn, with the note trimmed', async () => {
  const saveWeighIn = jest.spyOn(weighIns, 'saveWeighIn');
  const tree = render();
  await openEntry(tree);
  type(tree, KG, '82');
  type(tree, NOTE, '  after a run ');
  await press(tree, en.common.save);

  expect(saveWeighIn).toHaveBeenCalledWith({ date: isoDate(), weight: 82, unit: 'kg', note: '  after a run ' });
  expect(posts).toEqual([{ date: isoDate(), weight: 82, unit: 'kg', notes: 'after a run' }]);
  expect(field(tree, NOTE)).toBeUndefined();
  saveWeighIn.mockRestore();
});

test.each(['', '   '])('the note is optional: %p is saved as no note, not an empty one', async (note) => {
  const tree = render();
  await openEntry(tree);
  type(tree, KG, '82');
  type(tree, NOTE, note);
  await press(tree, en.common.save);

  expect(posts).toEqual([{ date: isoDate(), weight: 82, unit: 'kg' }]);
});

test('the note is one field capped at 140 characters, labelled in English only for now', async () => {
  const tree = render();
  await openEntry(tree);

  expect(NOTE).toBe('Note (optional)');
  expect(field(tree, NOTE).props.maxLength).toBe(140);
  for (const locale of [es, fr]) {
    expect((locale.goals as { logWeight?: { noteLabel?: string } }).logWeight?.noteLabel).toBeUndefined();
  }
});

test('error: a failed save keeps the weight and the note, and cancel clears both', async () => {
  // A 4xx is answered once, so the failure shows without waiting on a retry.
  postStatus = 400;
  const tree = render();
  await openEntry(tree);
  type(tree, KG, '82');
  type(tree, NOTE, 'after a run');
  await press(tree, en.common.save);

  expect(allText(tree)).toContain(en.goals.logWeight.failed);
  expect(field(tree, KG).props.value).toBe('82');
  expect(field(tree, NOTE).props.value).toBe('after a run');

  await press(tree, en.common.cancel);
  await press(tree, en.goals.logWeight.action);
  expect(field(tree, KG).props.value).toBe('');
  expect(field(tree, NOTE).props.value).toBe('');
});

test('error: the message and a 44 pt Retry show inline, the number stays, and Retry saves', async () => {
  postStatus = 500;
  const tree = render();
  await openEntry(tree);
  type(tree, KG, '82');
  await press(tree, en.common.save);

  expect(allText(tree)).toContain(en.goals.logWeight.failed);
  expect(field(tree, KG).props.value).toBe('82');
  expect(buttonWithTitle(tree, en.common.save)!.props.loading).toBe(false);
  const retry = findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function')[0];
  const slop = retry.props.hitSlop as { top: number; bottom: number };
  expect(slop.top + slop.bottom + 18).toBeGreaterThanOrEqual(44);

  postStatus = 201;
  await act(async () => {
    (retry.props.onPress as () => void)();
  });
  await settle();

  expect(posts).toHaveLength(2);
  expect(allText(tree)).not.toContain(en.goals.logWeight.failed);
  expect(useToastStore.getState().current?.message).toBe(en.goals.logWeight.saved);
});
