// Account screen (src/app/profile/account.tsx), the display name save. A failed save
// must not claim the name is kept: the user store is not kept across launches, and
// the next profile read puts the server's name back.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import AccountScreen from '@/app/profile/account';
import { useToastStore } from '@/components/display/toastStore';
import { api } from '@/lib/api';
import { useUserStore } from '@/lib/data/userStore';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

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

const get = api.profile.get as jest.Mock;
const update = api.profile.update as jest.Mock;

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

beforeEach(() => {
  get.mockReset().mockResolvedValue({ display_name: 'Sam', email: 'sam@example.com', avatar_url: null });
  update.mockReset();
  useToastStore.getState().dismiss();
});

async function renameTo(name: string) {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <AccountScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {});
  const field = findAll(tree, (p) => p.label === en.settings.accountDetails.displayName && typeof p.onChangeText === 'function')[0];
  act(() => (field.props.onChangeText as (v: string) => void)(name));
  await act(async () => (buttonWithTitle(tree, en.common.save)!.props.onPress as () => void)());
  return tree;
}

test('a failed save says so, keeps the old name, and leaves the typed one to save again', async () => {
  update.mockRejectedValueOnce(new Error('Network request failed'));
  const tree = await renameTo('Alex');
  expect(useToastStore.getState().current).toMatchObject({ message: en.preferences.food.saveFailed, tone: 'error' });
  expect(useUserStore.getState().profile.name).toBe('Sam');
  expect(buttonWithTitle(tree, en.common.save)!.props.disabled).toBe(false);

  update.mockResolvedValueOnce({ display_name: 'Alex' });
  await act(async () => (buttonWithTitle(tree, en.common.save)!.props.onPress as () => void)());
  expect(useUserStore.getState().profile.name).toBe('Alex');
  expect(useToastStore.getState().current).toMatchObject({ message: en.settings.accountDetails.nameUpdated, tone: 'success' });
});
