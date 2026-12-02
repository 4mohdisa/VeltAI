// PHASE4_ROWS.md row 31: on Connected apps (src/app/profile/integrations.tsx) each provider is
// busy on its own. A request on one leaves the other's buttons working, one's answer never ends
// the other's spinner, and Disconnect waits for its own provider's request.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import IntegrationsScreen from '@/app/profile/integrations';
import { Button } from '@/components/forms/Button';
import en from '@/lib/i18n/locales/en.json';
import { act, renderScreen, unmountAll } from './helpers';

jest.mock('@/components/display', () => ({
  ...jest.requireActual('@/components/display'),
  Skeleton: () => null,
}));

const mockList = jest.fn();
const mockSyncStrava = jest.fn();
const mockSyncWhoop = jest.fn();
const mockDisconnect = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    integrations: {
      list: () => mockList(),
      connectStrava: jest.fn(),
      connectWhoop: jest.fn(),
      syncStrava: () => mockSyncStrava(),
      syncWhoop: () => mockSyncWhoop(),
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
const SYNCED = { imported: 0, skipped: 0 };

type Tree = ReturnType<typeof renderScreen>;

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

/** The mock's next request stays on the wire until it is answered. */
function hold(mock: jest.Mock) {
  let answer: (body: unknown) => void = () => undefined;
  mock.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  return (body: unknown) => settleAfter(() => answer(body));
}

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <IntegrationsScreen />
    </SafeAreaProvider>,
  );
  await settleAfter(() => undefined);
  return tree;
}

/** A provider's buttons, in screen order: Strava first, then WHOOP. */
function buttons(tree: Tree, title: string) {
  const [strava, whoop] = tree.root.findAllByType(Button).filter((b) => b.props.title === title);
  return { strava, whoop };
}

/** Tap a button without waiting for the request it starts. */
const press = (button: Tree['root']) =>
  settleAfter(() => {
    (button.props.onPress as () => void)();
  });

/** What each provider's Sync and Disconnect show now. */
function state(tree: Tree) {
  const sync = buttons(tree, copy.syncNow);
  const disconnect = buttons(tree, copy.disconnect);
  return {
    strava: { syncing: sync.strava.props.loading, disconnectOff: disconnect.strava.props.disabled },
    whoop: { syncing: sync.whoop.props.loading, disconnectOff: disconnect.whoop.props.disabled },
  };
}

const IDLE = { syncing: false, disconnectOff: false };
const WORKING = { syncing: true, disconnectOff: true };

beforeEach(() => {
  mockList.mockReset().mockResolvedValue(BOTH);
  mockSyncStrava.mockReset();
  mockSyncWhoop.mockReset();
  mockDisconnect.mockReset();
});

afterEach(unmountAll);

test("a Strava sync in flight leaves WHOOP's buttons working", async () => {
  const tree = await render();
  const answerStrava = hold(mockSyncStrava);
  await press(buttons(tree, copy.syncNow).strava);
  expect(state(tree)).toEqual({ strava: WORKING, whoop: IDLE });

  mockSyncWhoop.mockResolvedValueOnce(SYNCED);
  await press(buttons(tree, copy.syncNow).whoop);
  expect(mockSyncWhoop).toHaveBeenCalledTimes(1);
  expect(state(tree)).toEqual({ strava: WORKING, whoop: IDLE });

  await answerStrava(SYNCED);
  expect(state(tree)).toEqual({ strava: IDLE, whoop: IDLE });
});

test("WHOOP finishing does not end Strava's spinner", async () => {
  const tree = await render();
  const answerStrava = hold(mockSyncStrava);
  const answerWhoop = hold(mockSyncWhoop);
  await press(buttons(tree, copy.syncNow).strava);
  await press(buttons(tree, copy.syncNow).whoop);
  expect(state(tree)).toEqual({ strava: WORKING, whoop: WORKING });

  await answerWhoop(SYNCED);
  expect(state(tree)).toEqual({ strava: WORKING, whoop: IDLE });

  await answerStrava(SYNCED);
  expect(state(tree)).toEqual({ strava: IDLE, whoop: IDLE });
});

test("Disconnect cannot be tapped while its provider's request runs", async () => {
  const tree = await render();
  const answerStrava = hold(mockSyncStrava);
  await press(buttons(tree, copy.syncNow).strava);
  expect(buttons(tree, copy.disconnect).strava.props.disabled).toBe(true);

  mockDisconnect.mockResolvedValueOnce({ disconnected: true });
  await press(buttons(tree, copy.disconnect).whoop);
  expect(mockDisconnect).toHaveBeenCalledWith('whoop');
  expect(state(tree).strava).toEqual(WORKING);

  await answerStrava(SYNCED);
  expect(state(tree).strava).toEqual(IDLE);
});
