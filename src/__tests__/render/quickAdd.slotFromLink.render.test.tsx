// Food "Quick add" (src/app/food/quick-add.tsx): the meal from the link's ?slot= is
// the one logged; a slot that is not a meal falls back to the meal for the time of
// day. The clock is fixed at 9:00, so the fallback is Breakfast, never Dinner.
// Same mocks as quickAdd.limits.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import QuickAddScreen from '@/app/food/quick-add';
import { act, findAll, renderScreen } from './helpers';

const mockRunOrQueue = jest.fn();
jest.mock('@/lib/offline/queue', () => ({
  ...jest.requireActual('@/lib/offline/queue'),
  runOrQueue: (...args: unknown[]) => mockRunOrQueue(...args),
  subscribe: () => () => undefined,
}));

jest.mock('@/components/display/toastStore', () => ({ showToast: jest.fn() }));

const mockParams: { slot?: string } = {};
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => mockParams,
  usePathname: () => '/food/quick-add',
  Href: {},
}));

jest.useFakeTimers({ now: new Date(2026, 8, 13, 9, 0, 0), doNotFake: ['setImmediate'] });

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

/** Opens Quick add from a link with `?slot=`, presses the Add pill and returns the meal sent. */
async function mealLoggedFrom(slot: string) {
  mockParams.slot = slot;
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <QuickAddScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    (findAll(tree, (p) => typeof p.title === 'string' && p.title.startsWith('Add ') && typeof p.onPress === 'function')[0].props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });
  return (mockRunOrQueue.mock.calls[0][1] as { meal_type: string }).meal_type;
}

beforeEach(() => {
  mockRunOrQueue.mockReset().mockResolvedValue({ id: 'row-1' });
});

test('?slot=Dinner logs the entry to Dinner', async () => {
  expect(await mealLoggedFrom('Dinner')).toBe('Dinner');
});

test('?slot=Brunch, not a meal, logs to the meal for the time of day', async () => {
  expect(await mealLoggedFrom('Brunch')).toBe('Breakfast');
});
