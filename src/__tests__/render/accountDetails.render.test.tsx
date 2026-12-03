// Account screen (src/app/profile/account.tsx), the display name save. A failed save
// must not claim the name is kept: the user store is not kept across launches, and
// the next profile read puts the server's name back. Row 31: the typed name and its
// save belong to the account they were made in.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import AccountScreen from '@/app/profile/account';
import { useToastStore } from '@/components/display/toastStore';
import { api } from '@/lib/api';
import { useUserStore } from '@/lib/data/userStore';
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

const get = api.profile.get as jest.Mock;
const update = api.profile.update as jest.Mock;

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const SAM = { display_name: 'Sam', email: 'sam@example.com', avatar_url: null };
const BEA = { display_name: 'Bea', email: 'bea@example.com', avatar_url: null };

beforeEach(async () => {
  await setQueueAccount('user-a');
  get.mockReset().mockResolvedValue(SAM);
  update.mockReset();
  useToastStore.getState().dismiss();
});

afterEach(async () => {
  unmountAll();
  await act(() => setQueueAccount(null));
});

type Tree = ReturnType<typeof renderScreen>;
const nameField = (tree: Tree) =>
  findAll(tree, (p) => p.label === en.settings.accountDetails.displayName && typeof p.onChangeText === 'function')[0];

async function typeName(name: string) {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <AccountScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {});
  act(() => (nameField(tree).props.onChangeText as (v: string) => void)(name));
  return tree;
}

async function renameTo(name: string) {
  const tree = await typeName(name);
  await act(async () => (buttonWithTitle(tree, en.common.save)!.props.onPress as () => void)());
  return tree;
}

async function switchToB() {
  get.mockResolvedValue(BEA);
  await act(() => setQueueAccount('user-b'));
  await act(async () => {});
}

test('a failed save says so, keeps the old name, and leaves the typed one to save again', async () => {
  update.mockRejectedValueOnce(new Error('Network request failed'));
  const tree = await renameTo('Alex');
  expect(useToastStore.getState().current).toMatchObject({ message: en.settings.accountDetails.nameNotSaved, tone: 'error' });
  expect(useUserStore.getState().profile.name).toBe('Sam');
  expect(buttonWithTitle(tree, en.common.save)!.props.disabled).toBe(false);

  update.mockResolvedValueOnce({ display_name: 'Alex' });
  await act(async () => (buttonWithTitle(tree, en.common.save)!.props.onPress as () => void)());
  expect(useUserStore.getState().profile.name).toBe('Alex');
  expect(useToastStore.getState().current).toMatchObject({ message: en.settings.accountDetails.nameUpdated, tone: 'success' });
});

test.each(['lands', 'fails'])("A's save that %s after the switch to B leaves B's name and says nothing", async (outcome) => {
  let answer: () => void = () => undefined;
  update.mockReturnValueOnce(
    new Promise((resolve, reject) => {
      answer = () => (outcome === 'lands' ? resolve({ display_name: 'Alex' }) : reject(new Error('Network request failed')));
    }),
  );
  const tree = await typeName('Alex');
  act(() => void (buttonWithTitle(tree, en.common.save)!.props.onPress as () => Promise<void>)());

  await switchToB();
  await act(async () => answer());

  expect(useUserStore.getState().profile.name).toBe('Bea');
  expect(nameField(tree).props.value).toBe('Bea');
  expect(useToastStore.getState().current).toBeNull();
});

test("A's typed name does not carry over to B", async () => {
  const tree = await typeName('Alex');
  await switchToB();
  expect(nameField(tree).props.value).toBe('Bea');
  expect(buttonWithTitle(tree, en.common.save)!.props.disabled).toBe(true);
  expect(update).not.toHaveBeenCalled();
});
