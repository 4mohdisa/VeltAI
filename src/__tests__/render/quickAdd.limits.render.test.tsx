// Food "Quick add" (src/app/food/quick-add.tsx): a figure over the server's
// per-entry bound sends nothing and says why; one exactly at the bound is sent as
// before. Same mocks as quickAdd.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import QuickAddScreen from '@/app/food/quick-add';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

const mockRunOrQueue = jest.fn();
jest.mock('@/lib/offline/queue', () => ({
  ...jest.requireActual('@/lib/offline/queue'),
  runOrQueue: (...args: unknown[]) => mockRunOrQueue(...args),
  subscribe: () => () => undefined,
}));

const mockShowToast = jest.fn();
jest.mock('@/components/display/toastStore', () => ({
  showToast: (...args: unknown[]) => mockShowToast(...args),
}));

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

/** Types `kcal` on the number bar, closes it, and presses the Add pill. */
async function addTyped(kcal: number) {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <QuickAddScreen />
    </SafeAreaProvider>,
  );
  const hero = findAll(
    tree,
    (p) => p.accessibilityLabel === en.food.tileEditLabel.replace('{{label}}', en.gymLog.celebration.calories) && typeof p.onPress === 'function',
  )[0];
  act(() => (hero.props.onPress as () => void)());
  const bar = findAll(tree, (p) => p.label === en.food.padCalories && typeof p.onDone === 'function')[0];
  act(() => (bar.props.onChange as (text: string, value: number) => void)(String(kcal), kcal));
  act(() => (bar.props.onDone as () => void)());
  await act(async () => {
    (findAll(tree, (p) => typeof p.title === 'string' && p.title.startsWith('Add ') && typeof p.onPress === 'function')[0].props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });
  return tree;
}

beforeEach(() => {
  mockRunOrQueue.mockReset().mockResolvedValue({ id: 'row-1' });
  mockShowToast.mockClear();
});

test('a figure over the bound sends nothing and says why', async () => {
  await addTyped(20001);
  expect(mockRunOrQueue).not.toHaveBeenCalled();
  expect(mockShowToast).toHaveBeenCalledWith({ message: en.labelScan.amountTooLarge, tone: 'error' });
});

test('a figure exactly at the bound is sent as before', async () => {
  await addTyped(20000);
  expect(mockRunOrQueue.mock.calls[0].slice(0, 2)).toEqual([
    '/api/food/logs',
    expect.objectContaining({ food_name: 'Quick add', calories: 20000, source: 'quick_add' }),
  ]);
});

test('a figure of 0, from a cleared entry, sends nothing and disables the pill', async () => {
  const tree = await addTyped(0);
  expect(findAll(tree, (p) => p.title === 'Add 0 kcal' && typeof p.onPress === 'function')[0].props.disabled).toBe(true);
  expect(mockRunOrQueue).not.toHaveBeenCalled();
  expect(mockShowToast).not.toHaveBeenCalled();
});
