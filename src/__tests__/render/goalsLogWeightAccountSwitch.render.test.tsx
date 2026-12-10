// Log weight on Goals (src/app/profile/goals.tsx): a weight and a note typed and not saved are
// the typist's only. When another account signs in, or the user signs out, the entry closes
// and opens empty, so nothing typed can be saved to the next account. Real screen, settings
// store and queue; the goals read and the save are mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GoalsScreen from '@/app/profile/goals';
import { api } from '@/lib/api';
import { saveWeighIn } from '@/lib/data/weighIns';
import en from '@/lib/i18n/locales/en.json';
import { closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import { useSettingsStore } from '@/lib/settings/store';
import { act, buttonWithTitle, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return { ...actual, api: { ...actual.api, goals: { get: jest.fn() } } };
});

jest.mock('@/lib/data/weighIns', () => ({
  ...jest.requireActual('@/lib/data/weighIns'),
  saveWeighIn: jest.fn(),
}));

jest.mock('@/lib/storage/secureStore', () => ({
  ...jest.requireActual('@/lib/storage/secureStore'),
  setItem: jest.fn().mockResolvedValue(true),
}));

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const KG = en.onboarding.measurements.weightKgA11y;
const NOTE = en.goals.logWeight.noteLabel;
const LEAVING: [string, () => Promise<void>][] = [
  ['another account signs in', () => setQueueAccount('user-b')],
  ['the user signs out', closeQueueSession],
];

type Tree = ReturnType<typeof renderScreen>;

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

const fields = (tree: Tree, label: string) =>
  findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onChangeText === 'function');
const type = (tree: Tree, label: string, text: string) =>
  act(() => (fields(tree, label)[0].props.onChangeText as (v: string) => void)(text));
const openEntry = (tree: Tree) => settleAfter(() => (buttonWithTitle(tree, en.goals.logWeight.action)!.props.onPress as () => void)());

beforeEach(async () => {
  (api.goals.get as jest.Mock).mockResolvedValue(null);
  jest.mocked(saveWeighIn).mockReset();
  await setQueueAccount('user-a');
  useSettingsStore.getState().reset();
});

afterEach(async () => {
  unmountAll();
  await setQueueAccount(null);
});

test.each(LEAVING)('when %s, the typed weight and note are gone and nothing is saved', async (_, leave) => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GoalsScreen />
    </SafeAreaProvider>,
  );
  await settleAfter(() => undefined);
  await openEntry(tree);
  type(tree, KG, '82');
  type(tree, NOTE, 'after a run');
  expect(String(fields(tree, KG)[0].props.value)).toBe('82');
  expect(String(fields(tree, NOTE)[0].props.value)).toBe('after a run');

  await settleAfter(leave);

  expect(fields(tree, KG).length).toBe(0);
  expect(fields(tree, NOTE).length).toBe(0);
  await openEntry(tree);
  expect(String(fields(tree, KG)[0].props.value)).toBe('');
  expect(String(fields(tree, NOTE)[0].props.value)).toBe('');
  expect(saveWeighIn).not.toHaveBeenCalled();
});
