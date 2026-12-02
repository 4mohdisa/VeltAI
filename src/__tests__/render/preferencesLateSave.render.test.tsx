// PHASE4_ROWS.md row 31: a cuisine save on Profile > Preferences
// (src/app/profile/preferences.tsx) closes only the sheet it was made in. Its sheet can be
// closed while the save runs; a diet sheet opened after that stays open when the save lands.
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
const render = () =>
  renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <PreferencesScreen />
    </SafeAreaProvider>,
  );
type Tree = ReturnType<typeof render>;
const pressable = (tree: Tree, matches: (label: string) => boolean) =>
  findAll(tree, (p) => typeof p.accessibilityLabel === 'string' && matches(p.accessibilityLabel) && typeof p.onPress === 'function')[0];
const tap = async (node: { props: { onPress?: unknown } }) => {
  await act(async () => {
    (node.props.onPress as () => void)();
  });
  await settle();
};
const sheet = (tree: Tree) => findAll(tree, (p) => typeof p.visible === 'boolean' && typeof p.onClose === 'function')[0];

let answerPatch: () => void = () => undefined;

beforeEach(async () => {
  await setQueueAccount('user-a');
  useToastStore.getState().dismiss();
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string, init?: Init) =>
    init?.method === 'PATCH'
      ? new Promise((resolve) => (answerPatch = () => resolve(json({ ...STORED, cuisines: ['western'] }))))
      : url.includes('/api/onboarding/preferences')
        ? json(STORED)
        : json({}),
  );
});

afterEach(async () => {
  answerPatch();
  await settle();
  unmountAll();
  await act(() => setQueueAccount(null));
});

test('a cuisine save that lands after a diet sheet was opened leaves the diet sheet open', async () => {
  const tree = render();
  await settle();

  await tap(pressable(tree, (l) => l.startsWith(`${en.preferences.food.cuisines},`)));
  await tap(pressable(tree, (l) => l === en.onboarding.cuisine.options.western));
  await tap(buttonWithTitle(tree, en.common.save)!);
  await act(async () => (sheet(tree).props.onClose as () => void)());
  await tap(pressable(tree, (l) => l.startsWith(`${en.preferences.food.dietary},`)));
  expect(sheet(tree).props).toMatchObject({ visible: true, title: en.preferences.food.dietary });

  answerPatch();
  await settle();
  await settle();

  expect(useToastStore.getState().current).toMatchObject({ message: en.preferences.food.saved, tone: 'success' });
  expect(sheet(tree).props).toMatchObject({ visible: true, title: en.preferences.food.dietary });
});
