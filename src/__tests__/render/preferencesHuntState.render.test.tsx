// Row 31 hunt: a failed first read of diet and cuisines must not claim the user has
// none. Before, both rows said "Not set" under the load-failed notice.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import PreferencesScreen from '@/app/profile/preferences';
import { useUserStore } from '@/lib/data/userStore';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, findAll, renderScreen } from './helpers';

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const json = (data: unknown, status = 200) =>
  Promise.resolve({ ok: status < 300, status, json: async () => ({ data, error: status < 300 ? null : 'error' }) });
const setFetch = (getStatus: number) => {
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string) =>
    url.includes('/api/onboarding/preferences')
      ? getStatus < 300
        ? json({ cuisines: ['western'], dietary_requirements: ['vegan'] })
        : json(null, getStatus)
      : json({}),
  );
};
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

// A retry's read is held open, then answered at teardown so no request outlives the test.
const held: (() => void)[] = [];
const holdNextRead = () => {
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(
    () => new Promise((resolve) => held.push(() => resolve(json(null, 400)))),
  );
};
const tryAgain = (tree: ReturnType<typeof render>) =>
  findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function')[0];
const retry = async (tree: ReturnType<typeof render>) => {
  holdNextRead();
  await act(async () => {
    (tryAgain(tree).props.onPress as () => void)();
  });
};

beforeEach(() => useUserStore.getState().resetProfile());
afterEach(async () => {
  held.splice(0).forEach((answer) => answer());
  await settle();
});

test('a failed first read does not say the diet and cuisines are not set', async () => {
  setFetch(400);
  const tree = render();
  await settle();
  expect(allText(tree)).toContain(en.preferences.food.loadFailed);
  expect(allText(tree)).not.toContain(en.preferences.food.notSet);
});

test('a failed read keeps showing values the device already holds', async () => {
  useUserStore.getState().setProfile({ cuisines: ['western'], restrictions: ['vegan'] });
  setFetch(400);
  const tree = render();
  await settle();
  expect(allText(tree)).toContain(en.preferences.food.loadFailed);
  expect(allText(tree)).toContain(en.onboarding.dietary.options.vegan);
  expect(allText(tree)).toContain(en.onboarding.cuisine.options.western);
});

test('a read that succeeds with nothing stored still says Not set', async () => {
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(() => json({ cuisines: [], dietary_requirements: [] }));
  const tree = render();
  await settle();
  expect(allText(tree)).toContain(en.preferences.food.notSet);
});

test('while Try again reads, the notice and its button are gone and the rows say Loading', async () => {
  setFetch(400);
  const tree = render();
  await settle();
  expect(tryAgain(tree)).toBeDefined();

  await retry(tree);
  expect(allText(tree)).not.toContain(en.preferences.food.loadFailed);
  expect(tryAgain(tree)).toBeUndefined();
  expect(allText(tree)).toContain(en.preferences.food.loading);

  held.splice(0).forEach((answer) => answer());
  await settle();
  expect(allText(tree)).toContain(en.preferences.food.loadFailed);
  expect(allText(tree)).toContain('—');
});

test('while Try again reads, values the device holds stay on the rows', async () => {
  useUserStore.getState().setProfile({ cuisines: ['western'], restrictions: ['vegan'] });
  setFetch(400);
  const tree = render();
  await settle();

  await retry(tree);
  expect(allText(tree)).not.toContain(en.preferences.food.loadFailed);
  expect(allText(tree)).toContain(en.onboarding.dietary.options.vegan);
  expect(allText(tree)).toContain(en.onboarding.cuisine.options.western);
});
