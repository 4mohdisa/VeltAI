// PHASE4_ROWS.md row 31: on Connected apps (src/app/profile/integrations.tsx) a provider's
// busy state shows on the next render only, so a second tap on Sync now in the same frame
// reaches the handler too. It must not sync twice or show two toasts, and the other
// provider stays free to sync meanwhile.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import IntegrationsScreen from '@/app/profile/integrations';
import { useToastStore } from '@/components/display/toastStore';
import { Button } from '@/components/forms/Button';
import en from '@/lib/i18n/locales/en.json';
import { act, renderScreen, unmountAll } from './helpers';

jest.mock('@/components/display', () => ({
  ...jest.requireActual('@/components/display'),
  Skeleton: () => null,
}));

const mockSyncStrava = jest.fn();
const mockSyncWhoop = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    integrations: {
      list: async () => [
        { provider: 'strava', connected: true, last_sync_at: null },
        { provider: 'whoop', connected: true, last_sync_at: null },
      ],
      connectStrava: jest.fn(),
      connectWhoop: jest.fn(),
      syncStrava: () => mockSyncStrava(),
      syncWhoop: () => mockSyncWhoop(),
      disconnect: jest.fn(),
    },
  },
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

let held: (() => void)[] = [];
const holdAll = (mock: jest.Mock) =>
  mock.mockImplementation(() => new Promise((resolve) => held.push(() => resolve({ imported: 1, skipped: 0 }))));

beforeEach(() => {
  held = [];
  holdAll(mockSyncStrava.mockReset());
  holdAll(mockSyncWhoop.mockReset());
  useToastStore.getState().dismiss();
});

afterEach(async () => {
  held.splice(0).forEach((answer) => answer());
  await settle();
  unmountAll();
});

test('two taps on Sync now in the same frame sync once, with one toast, and leave the other provider free', async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <IntegrationsScreen />
    </SafeAreaProvider>,
  );
  await settle();
  const [strava, whoop] = tree.root.findAllByType(Button).filter((b) => b.props.title === en.profile.integrations.syncNow);

  const toasts: string[] = [];
  const stop = useToastStore.subscribe((s, prev) => {
    if (s.current && s.current !== prev.current) toasts.push(s.current.message);
  });
  const press = strava.props.onPress as () => void;
  act(() => {
    press();
    press();
    (whoop.props.onPress as () => void)();
  });
  expect(mockSyncStrava).toHaveBeenCalledTimes(1);
  expect(mockSyncWhoop).toHaveBeenCalledTimes(1);

  held.splice(0, 1).forEach((answer) => answer());
  await settle();
  stop();
  expect(toasts).toHaveLength(1);
});
