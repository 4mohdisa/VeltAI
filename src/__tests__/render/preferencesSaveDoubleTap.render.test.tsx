// PHASE4_ROWS.md row 31: Save on the Profile > Preferences cuisine sheet
// (src/app/profile/preferences.tsx) shows its spinner only on the next render, so a second
// tap in the same frame reaches the handler too. It must not send the save again, and the
// user must see one success toast.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import PreferencesScreen from '@/app/profile/preferences';
import { useToastStore } from '@/components/display/toastStore';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, buttonWithTitle, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

type Init = { method?: string };
const json = (data: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => ({ data, error: null }) });
const STORED = { cuisines: ['south_asian'], dietary_requirements: ['halal'] };

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};
const fetchMock = () => globalThis.fetch as unknown as jest.Mock;
const patches = () => fetchMock().mock.calls.filter(([, init]) => (init as Init | undefined)?.method === 'PATCH');

let held: (() => void)[] = [];
const answerAll = async () => {
  held.splice(0).forEach((answer) => answer());
  await settle();
  await settle();
};

beforeEach(async () => {
  await setQueueAccount('user-a');
  useToastStore.getState().dismiss();
  held = [];
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string, init?: Init) =>
    init?.method === 'PATCH'
      ? new Promise((resolve) => held.push(() => resolve(json({ ...STORED, cuisines: ['western'] }))))
      : url.includes('/api/onboarding/preferences')
        ? json(STORED)
        : json({}),
  );
});

afterEach(async () => {
  await answerAll();
  unmountAll();
  await act(() => setQueueAccount(null));
});

test('two taps on Save in the same frame send the cuisines once and show one toast', async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <PreferencesScreen />
    </SafeAreaProvider>,
  );
  await settle();
  const pressable = (matches: (label: string) => boolean) =>
    findAll(tree, (p) => typeof p.accessibilityLabel === 'string' && matches(p.accessibilityLabel) && typeof p.onPress === 'function')[0];
  await act(async () => (pressable((l) => l.startsWith(`${en.preferences.food.cuisines},`)).props.onPress as () => void)());
  await act(async () => (pressable((l) => l === en.onboarding.cuisine.options.western).props.onPress as () => void)());

  const toasts: string[] = [];
  const stop = useToastStore.subscribe((s, prev) => {
    if (s.current && s.current !== prev.current) toasts.push(s.current.message);
  });
  const press = buttonWithTitle(tree, en.common.save)!.props.onPress as () => void;
  act(() => {
    press();
    press();
  });
  await settle();
  expect(patches()).toHaveLength(1);

  await answerAll();
  stop();
  expect(toasts).toEqual([en.preferences.food.saved]);
});
