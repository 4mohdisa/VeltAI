// PHASE4_ROWS.md row 31: a diet or cuisine save on Profile > Preferences
// (src/app/profile/preferences.tsx) that is answered after an account switch
// belongs to the account that started it, so the next account sees no toast.
// An open diet sheet goes with the account it was opened in.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import PreferencesScreen from '@/app/profile/preferences';
import { useToastStore } from '@/components/display/toastStore';
import { useUserStore } from '@/lib/data/userStore';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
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
const pressable = (tree: ReturnType<typeof render>, matches: (label: string) => boolean) =>
  findAll(tree, (p) => typeof p.accessibilityLabel === 'string' && matches(p.accessibilityLabel) && typeof p.onPress === 'function')[0];
const tap = async (node: { props: { onPress?: unknown } }) => {
  await act(async () => {
    (node.props.onPress as () => void)();
  });
  await settle();
};

beforeEach(async () => {
  await setQueueAccount('user-a');
  useUserStore.getState().resetProfile();
  useToastStore.getState().dismiss();
});

afterEach(() => setQueueAccount(null));

test.each([200, 400])('a save answered %s after a switch to B shows B no toast and changes nothing', async (patchStatus) => {
  let answerPatch: () => void = () => undefined;
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string, init?: Init) =>
    init?.method === 'PATCH'
      ? new Promise((resolve) => (answerPatch = () => resolve(patchStatus < 300 ? json({ ...STORED, cuisines: ['western'] }) : json(null, patchStatus))))
      : url.includes('/api/onboarding/preferences')
        ? json(STORED)
        : json({}),
  );
  const tree = render();
  await settle();

  await tap(pressable(tree, (l) => l.startsWith(`${en.preferences.food.cuisines},`)));
  await tap(pressable(tree, (l) => l === en.onboarding.cuisine.options.western));
  await tap(buttonWithTitle(tree, en.common.save)!);
  const { profile } = useUserStore.getState();

  await act(() => setQueueAccount('user-b'));
  answerPatch();
  await settle();
  await settle();

  expect(useToastStore.getState().current).toBeNull();
  expect(useUserStore.getState().profile).toEqual(profile);
});

test("a diet sheet open for A closes on a switch to B, and B's values show", async () => {
  const OF_B = { cuisines: ['western'], dietary_requirements: ['vegan'] };
  const reads = [STORED, OF_B];
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string) =>
    url.includes('/api/onboarding/preferences') ? json(reads.shift()) : json({}),
  );
  const tree = render();
  await settle();
  await tap(pressable(tree, (l) => l.startsWith(`${en.preferences.food.dietary},`)));
  expect(buttonWithTitle(tree, en.common.save)).toBeDefined();

  await act(() => setQueueAccount('user-b'));
  await settle();

  expect(buttonWithTitle(tree, en.common.save)).toBeUndefined();
  expect(allText(tree)).toContain(en.onboarding.dietary.options.vegan);
  expect(allText(tree)).not.toContain(en.onboarding.dietary.options.halal);
});
