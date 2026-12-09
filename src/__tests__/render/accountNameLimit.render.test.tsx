// PHASE4_ROWS.md row 31: Account (src/app/profile/account.tsx). The display name had no
// length limit, so a very long pasted name was saved as it was. The field now stops at 50
// characters, the server's own limit (backend/internal/auth/profile.go), and says so.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import AccountScreen from '@/app/profile/account';
import { api } from '@/lib/api';
import { useUserStore } from '@/lib/data/userStore';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, allText, buttonWithTitle, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return {
    ...actual,
    api: { ...actual.api, profile: { get: jest.fn(), update: jest.fn() }, onboarding: { get: jest.fn(async () => null) } },
  };
});
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));

const get = api.profile.get as jest.Mock;

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const MAX = 50;
const copy = en.settings.accountDetails;
const LIMIT_MESSAGE = copy.nameMax.replace('{{max}}', String(MAX));

type Tree = ReturnType<typeof renderScreen>;
const nameField = (tree: Tree) => findAll(tree, (p) => p.label === copy.displayName && typeof p.onChangeText === 'function')[0];
const save = (tree: Tree) => buttonWithTitle(tree, en.common.save)!;

async function openAndType(name: string) {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <AccountScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {});
  await act(async () => (nameField(tree).props.onChangeText as (text: string) => void)(name));
  return tree;
}

beforeEach(async () => {
  await setQueueAccount('user-a');
  useUserStore.getState().setProfile({ name: 'Sam', email: 'sam@example.com' });
  get.mockReset().mockResolvedValue({ display_name: 'Sam', email: 'sam@example.com', avatar_url: null });
});

afterEach(async () => {
  unmountAll();
  await act(() => setQueueAccount(null));
});

test('the field stops at 50 characters and says so once the name reaches it', async () => {
  const tree = await openAndType('a'.repeat(MAX));

  expect(nameField(tree).props.maxLength).toBe(MAX);
  expect(allText(tree)).toContain(LIMIT_MESSAGE);
  expect(save(tree).props.disabled).toBe(false);
});

test('a shorter name shows no limit message', async () => {
  const tree = await openAndType('Sam Lee');

  expect(allText(tree)).not.toContain(LIMIT_MESSAGE);
});

test('a name over the limit cannot be saved', async () => {
  const tree = await openAndType('a'.repeat(MAX + 1));

  expect(allText(tree)).toContain(LIMIT_MESSAGE);
  expect(save(tree).props.disabled).toBe(true);
});
