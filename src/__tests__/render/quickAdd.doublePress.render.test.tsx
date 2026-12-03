// Food "Quick add" (src/app/food/quick-add.tsx): two presses of Add before the first
// write settles log one entry, and a write that fails lets the next press log again.
// The offline queue is mocked as in quickAdd.coldAnchor.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import QuickAddScreen from '@/app/food/quick-add';
import { useFoodStore } from '@/lib/data/foodStore';
import { act, findAll, renderScreen } from './helpers';

const mockRunOrQueue = jest.fn();
jest.mock('@/lib/offline/queue', () => ({
  ...jest.requireActual('@/lib/offline/queue'),
  runOrQueue: (...args: unknown[]) => mockRunOrQueue(...args),
  subscribe: () => () => undefined,
}));

jest.mock('@/components/display/toastStore', () => ({ showToast: jest.fn() }));

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  usePathname: () => '/food/quick-add',
  Href: {},
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

function render() {
  return renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <QuickAddScreen />
    </SafeAreaProvider>,
  );
}

const pressAdd = (tree: ReturnType<typeof render>) =>
  (findAll(tree, (p) => typeof p.title === 'string' && p.title.startsWith('Add ') && typeof p.onPress === 'function')[0].props.onPress as () => void)();

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

beforeEach(() => {
  useFoodStore.getState().reset();
  mockRunOrQueue.mockReset();
});

test('two quick presses of Add log one entry', async () => {
  let answer: (row: { id: string }) => void = () => undefined;
  mockRunOrQueue.mockReturnValue(new Promise((resolve) => (answer = resolve)));
  const tree = render();

  await act(async () => {
    pressAdd(tree);
    pressAdd(tree);
  });
  await act(async () => answer({ id: 'row-1' }));
  await settle();

  expect(mockRunOrQueue).toHaveBeenCalledTimes(1);
});

test('after a write that fails, the next press logs again', async () => {
  mockRunOrQueue.mockRejectedValueOnce(new Error('400')).mockResolvedValue({ id: 'row-1' });
  const tree = render();

  await act(async () => pressAdd(tree));
  await settle();
  await act(async () => pressAdd(tree));
  await settle();

  expect(mockRunOrQueue).toHaveBeenCalledTimes(2);
});
