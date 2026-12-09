// PHASE4_ROWS.md row 31: Retry on the Connected apps load-failed notice
// (src/app/profile/integrations.tsx) read the list again with nothing on screen to say so, so
// a second failure looked as if the tap did nothing. Retry now reads as loading: the eyebrow
// says so and the notice leaves; the skeleton shows only when no list is held, and a held
// list stays visible. A second failure brings the notice back; a success clears it.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import IntegrationsScreen from '@/app/profile/integrations';
import { Skeleton } from '@/components/display';
import { Button } from '@/components/forms/Button';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, findAll, renderScreen, unmountAll } from './helpers';

// The real Skeleton needs reanimated's useReducedMotion, which this render
// environment does not provide (see integrations.render.test.tsx).
jest.mock('@/components/display', () => ({
  ...jest.requireActual('@/components/display'),
  Skeleton: () => null,
}));

const mockList = jest.fn();
const mockSyncStrava = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    integrations: {
      list: () => mockList(),
      connectStrava: jest.fn(),
      connectWhoop: jest.fn(),
      syncStrava: () => mockSyncStrava(),
      syncWhoop: jest.fn(),
      disconnect: jest.fn(),
    },
  },
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const copy = en.profile.integrations;
const FAILED = en.integrationsDetails.loadFailed;
const READING = en.profile.connectionsSyncing;
const BOTH = [
  { provider: 'strava', connected: true, last_sync_at: null },
  { provider: 'whoop', connected: true, last_sync_at: null },
];
const DOWN = new Error('network request failed');

type Tree = ReturnType<typeof renderScreen>;

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

/** The next list stays on the wire until it is answered or fails. */
function holdList() {
  let answer: (list: unknown) => void = () => undefined;
  let fail: (e: Error) => void = () => undefined;
  mockList.mockReturnValueOnce(
    new Promise((resolve, reject) => {
      answer = resolve;
      fail = reject;
    }),
  );
  return {
    answer: (list: unknown) => settleAfter(() => answer(list)),
    fail: () => settleAfter(() => fail(DOWN)),
  };
}

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <IntegrationsScreen />
    </SafeAreaProvider>,
  );
  await settleAfter(() => undefined);
  return tree;
}

const pressRetry = (tree: Tree) =>
  settleAfter(() => {
    const retry = findAll(tree, (p) => p.accessibilityLabel === 'Try again' && typeof p.onPress === 'function')[0];
    (retry.props.onPress as () => void)();
  });
/** The eyebrow says the list is being read. Matched whole: "Sync now" holds the same word. */
const reading = (tree: Tree) => allText(tree).includes(`"children":${JSON.stringify([READING])}`);
const skeletons = (tree: Tree) => tree.root.findAllByType(Skeleton).length;
const syncButtons = (tree: Tree) => tree.root.findAllByType(Button).filter((b) => b.props.title === copy.syncNow).length;

beforeEach(() => {
  mockList.mockReset();
  mockSyncStrava.mockReset().mockResolvedValue({ imported: 0, skipped: 0 });
});

afterEach(unmountAll);

test('nothing held: Retry shows the skeleton, a second failure shows the notice again, a success clears it', async () => {
  mockList.mockRejectedValueOnce(DOWN);
  const tree = await render();
  expect(allText(tree)).toContain(FAILED);
  expect(skeletons(tree)).toBe(0);

  const second = holdList();
  await pressRetry(tree);
  expect(skeletons(tree)).toBe(2);
  expect(reading(tree)).toBe(true);
  expect(allText(tree)).not.toContain(FAILED);

  await second.fail();
  expect(skeletons(tree)).toBe(0);
  expect(allText(tree)).toContain(FAILED);
  expect(reading(tree)).toBe(false);

  const third = holdList();
  await pressRetry(tree);
  await third.answer(BOTH);
  expect(allText(tree)).not.toContain(FAILED);
  expect(syncButtons(tree)).toBe(2);
});

test('a list held: Retry keeps the connections on screen while it reads, through a second failure', async () => {
  mockList.mockResolvedValueOnce(BOTH).mockRejectedValueOnce(DOWN);
  const tree = await render();
  await settleAfter(() => {
    (tree.root.findAllByType(Button).filter((b) => b.props.title === copy.syncNow)[0].props.onPress as () => void)();
  });
  expect(allText(tree)).toContain(FAILED);
  expect(syncButtons(tree)).toBe(2);

  const second = holdList();
  await pressRetry(tree);
  expect(reading(tree)).toBe(true);
  expect(allText(tree)).not.toContain(FAILED);
  expect(skeletons(tree)).toBe(0);
  expect(syncButtons(tree)).toBe(2);

  await second.fail();
  expect(allText(tree)).toContain(FAILED);
  expect(syncButtons(tree)).toBe(2);

  const third = holdList();
  await pressRetry(tree);
  await third.answer(BOTH);
  expect(allText(tree)).not.toContain(FAILED);
  expect(reading(tree)).toBe(false);
  expect(syncButtons(tree)).toBe(2);
});
