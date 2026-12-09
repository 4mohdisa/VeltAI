// Row 31 hunt: a failed first read of diet and cuisines must not claim the user has
// none. Before, both rows said "Not set" under the load-failed notice.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import PreferencesScreen from '@/app/profile/preferences';
import { useUserStore } from '@/lib/data/userStore';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, renderScreen } from './helpers';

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

beforeEach(() => useUserStore.getState().resetProfile());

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
