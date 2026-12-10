// PHASE4_ROWS.md row 31: on Connected apps (src/app/profile/integrations.tsx) the list is read
// again after each action. When that read fails, the list already held stays under the
// load-failed notice: a connected provider used to fall back to its Connect button. A provider
// just disconnected is dropped from the held list, so it does not read as still connected.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import IntegrationsScreen from '@/app/profile/integrations';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, renderScreen, unmountAll } from './helpers';

jest.mock('@/components/display', () => ({
  ...jest.requireActual('@/components/display'),
  Skeleton: () => null,
}));

const mockList = jest.fn();
const mockSyncStrava = jest.fn();
const mockDisconnect = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    integrations: {
      list: () => mockList(),
      connectStrava: jest.fn(),
      connectWhoop: jest.fn(),
      syncStrava: () => mockSyncStrava(),
      syncWhoop: jest.fn(),
      disconnect: (provider: string) => mockDisconnect(provider),
    },
  },
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const copy = en.profile.integrations;
const BOTH = [
  { provider: 'strava', connected: true, last_sync_at: null },
  { provider: 'whoop', connected: true, last_sync_at: null },
];

type Tree = ReturnType<typeof renderScreen>;

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <IntegrationsScreen />
    </SafeAreaProvider>,
  );
  await settleAfter(() => undefined);
  return tree;
}

// Strava's connect control is its own brand button, not the app's Button, so the title is matched on any control.
const titled = (tree: Tree, title: string) => tree.root.findAll((n) => typeof n.type !== 'string' && n.props.title === title && typeof n.props.onPress === 'function');
const press = (button: Tree['root']) => settleAfter(() => (button.props.onPress as () => void)());

beforeEach(() => {
  mockList.mockReset().mockResolvedValueOnce(BOTH).mockRejectedValue(new Error('network request failed'));
  mockSyncStrava.mockReset().mockResolvedValue({ imported: 0, skipped: 0 });
  mockDisconnect.mockReset().mockResolvedValue(undefined);
});

afterEach(unmountAll);

test('a failed list after a sync keeps both providers connected, under the notice', async () => {
  const tree = await render();
  await press(titled(tree, copy.syncNow)[0]);

  expect(mockList).toHaveBeenCalledTimes(2);
  expect(allText(tree)).toContain(en.integrationsDetails.loadFailed);
  expect(titled(tree, copy.syncNow)).toHaveLength(2);
  expect(titled(tree, copy.connectWithStrava)).toHaveLength(0);
});

test('a failed list after a disconnect shows that provider not connected and keeps the other', async () => {
  const tree = await render();
  await press(titled(tree, copy.disconnect)[0]);

  expect(mockDisconnect).toHaveBeenCalledWith('strava');
  expect(allText(tree)).toContain(en.integrationsDetails.loadFailed);
  expect(titled(tree, copy.connectWithStrava)).toHaveLength(1);
  expect(titled(tree, copy.syncNow)).toHaveLength(1);
});
