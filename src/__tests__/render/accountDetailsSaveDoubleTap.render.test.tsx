// Account screen (src/app/profile/account.tsx), row 31: Save disables itself only on the
// next render, so a second tap in the same frame reaches the handler too. It must not send
// the name a second time while the first save is on the wire.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import AccountScreen from '@/app/profile/account';
import { useToastStore } from '@/components/display/toastStore';
import { api } from '@/lib/api';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, buttonWithTitle, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return {
    ...actual,
    api: {
      ...actual.api,
      profile: { get: jest.fn(), update: jest.fn() },
      onboarding: { get: jest.fn(async () => null) },
    },
  };
});

const update = api.profile.update as jest.Mock;

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

beforeEach(async () => {
  await setQueueAccount('user-a');
  (api.profile.get as jest.Mock).mockReset().mockResolvedValue({ display_name: 'Sam', email: 'sam@example.com', avatar_url: null });
  update.mockReset();
  useToastStore.getState().dismiss();
});

afterEach(async () => {
  unmountAll();
  await act(() => setQueueAccount(null));
});

test('two taps on Save in the same frame send the name once', async () => {
  let answer: () => void = () => undefined;
  update.mockReturnValueOnce(new Promise((resolve) => (answer = () => resolve({ display_name: 'Alex' }))));
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <AccountScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {});
  const field = findAll(tree, (p) => p.label === en.settings.accountDetails.displayName && typeof p.onChangeText === 'function')[0];
  act(() => (field.props.onChangeText as (v: string) => void)('Alex'));

  const press = buttonWithTitle(tree, en.common.save)!.props.onPress as () => Promise<void>;
  act(() => {
    void press();
    void press();
  });
  expect(update).toHaveBeenCalledTimes(1);

  await act(async () => answer());
  expect(useToastStore.getState().current).toMatchObject({ message: en.settings.accountDetails.nameUpdated, tone: 'success' });
});
