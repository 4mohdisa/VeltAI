// PHASE4_ROWS.md row 31: Account (src/app/profile/account.tsx). While the first profile read
// ran with nothing stored, the name and email sat blank with nothing to say a read was
// running. The screen now shows a skeleton in their place until the read lands or fails.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import AccountScreen from '@/app/profile/account';
import { api } from '@/lib/api';
import { useUserStore } from '@/lib/data/userStore';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, allText, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return {
    ...actual,
    api: { ...actual.api, profile: { get: jest.fn(), update: jest.fn() }, onboarding: { get: jest.fn(async () => null) } },
  };
});
jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => jest.requireActual('react').createElement('Skeleton', { testID: 'skeleton' }),
}));

const get = api.profile.get as jest.Mock;

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const SAM = { display_name: 'Sam', email: 'sam@example.com', avatar_url: null };
const copy = en.settings.accountDetails;

type Tree = ReturnType<typeof renderScreen>;
const skeletons = (tree: Tree) => findAll(tree, (p) => p.testID === 'skeleton').length;
const nameField = (tree: Tree) => findAll(tree, (p) => p.label === copy.displayName && typeof p.onChangeText === 'function')[0];

async function open() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <AccountScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {});
  return tree;
}

beforeEach(async () => {
  await setQueueAccount('user-a');
  useUserStore.getState().setProfile({ name: '', email: '' });
  get.mockReset();
});

afterEach(async () => {
  unmountAll();
  await act(() => setQueueAccount(null));
});

test('the first read with nothing stored shows a skeleton, then the name and email', async () => {
  let land: (profile: typeof SAM) => void = () => undefined;
  get.mockReturnValue(new Promise((r) => (land = r)));
  const tree = await open();

  expect(skeletons(tree)).toBeGreaterThan(0);
  expect(nameField(tree)).toBeUndefined();
  expect(allText(tree)).not.toContain(copy.email);

  await act(async () => land(SAM));
  expect(skeletons(tree)).toBe(0);
  expect(nameField(tree).props.value).toBe('Sam');
  expect(allText(tree)).toContain('sam@example.com');
});

test('a first read that fails ends the skeleton and shows the failure with the empty field', async () => {
  get.mockRejectedValue(new Error('network request failed'));
  const tree = await open();

  expect(skeletons(tree)).toBe(0);
  expect(allText(tree)).toContain(copy.loadFailed);
  expect(nameField(tree).props.value).toBe('');
});

test('a read again with the profile held keeps the name on screen', async () => {
  useUserStore.getState().setProfile({ name: 'Sam', email: 'sam@example.com' });
  let land: (profile: typeof SAM) => void = () => undefined;
  get.mockReturnValue(new Promise((r) => (land = r)));
  const tree = await open();

  expect(skeletons(tree)).toBe(0);
  expect(nameField(tree).props.value).toBe('Sam');
  await act(async () => land(SAM));
});
