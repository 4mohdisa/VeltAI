// Food "Quick add" (src/app/food/quick-add.tsx) opened cold from lume://food/quick-add
// has no tab under it to move the day on at midnight. Left open across midnight, its
// entry is logged to the new day; a past day the user chose stays chosen. The clock
// is fixed, and the offline queue is mocked as in quickAdd.limits.render.test.tsx.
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

/** Opens Quick add, moves the clock past midnight, presses Add and returns the day sent. */
async function dayLoggedAfterMidnight() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <QuickAddScreen />
    </SafeAreaProvider>,
  );
  jest.setSystemTime(new Date(2026, 8, 14, 0, 10, 0));
  await act(async () => {
    (findAll(tree, (p) => typeof p.title === 'string' && p.title.startsWith('Add ') && typeof p.onPress === 'function')[0].props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });
  return (mockRunOrQueue.mock.calls[0][1] as { date: string }).date;
}

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 8, 13, 23, 50, 0), doNotFake: ['setImmediate'] });
  useFoodStore.getState().reset();
  mockRunOrQueue.mockReset().mockResolvedValue({ id: 'row-1' });
});

afterEach(() => jest.useRealTimers());

test('opened on today and left open past midnight, the entry is logged to the new day', async () => {
  expect(await dayLoggedAfterMidnight()).toBe('2026-09-14');
});

test('a past day the user chose stays the day logged to', async () => {
  useFoodStore.getState().setSelectedDate('2026-09-10');
  expect(await dayLoggedAfterMidnight()).toBe('2026-09-10');
});
