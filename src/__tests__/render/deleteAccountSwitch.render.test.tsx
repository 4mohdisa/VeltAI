// PHASE4_ROWS.md row 31, hunt round 989: Delete account (src/app/profile/delete-account.tsx)
// answered after another account signed in. ACCOUNT_DELETED signs out whoever is signed in,
// so the answer of A's delete must neither tell B their account went nor sign B out. A's own
// sign-out before the answer (the deletion can end the session first) still finishes the flow.
// Round 1008: B never sees A's spinner, and can delete their own account meanwhile.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import DeleteAccountScreen from '@/app/profile/delete-account';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

const mockDelete = jest.fn();
const mockDispatch = jest.fn();
const mockShowToast = jest.fn();

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: { profile: { delete: () => mockDelete() } },
}));
jest.mock('@/lib/auth/appState', () => ({
  useAppState: () => ({ dispatch: mockDispatch }),
}));
jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useNavigation: () => ({ addListener: () => () => undefined, goBack: jest.fn() }),
}));
jest.mock('@/components/display/toastStore', () => ({
  showToast: (...args: unknown[]) => mockShowToast(...args),
}));
jest.mock('@/lib/storage/secureStore', () => ({
  ...jest.requireActual('@/lib/storage/secureStore'),
  setItem: jest.fn().mockResolvedValue(true),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const copy = en.settings.deleteAccountDetails;

type Tree = ReturnType<typeof renderScreen>;

const press = (tree: Tree, title: string) =>
  act(() => {
    (buttonWithTitle(tree, title)!.props.onPress as () => void)();
  });

/** Opens the screen, confirms twice, types DELETE and presses Delete with the answer held. */
async function deleteHeld() {
  let answer: () => void = () => undefined;
  let fail: () => void = () => undefined;
  mockDelete.mockReturnValueOnce(
    new Promise<void>((resolve, reject) => {
      answer = resolve;
      fail = () => reject(new Error('offline'));
    }),
  );
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <DeleteAccountScreen />
    </SafeAreaProvider>,
  );
  confirm(tree);
  expect(mockDelete).toHaveBeenCalledTimes(1);
  return { tree, answer: () => act(async () => answer()), fail: () => act(async () => fail()) };
}

/** Steps through the flow, types DELETE and presses Delete. */
function confirm(tree: Tree) {
  press(tree, copy.continue);
  press(tree, copy.understandContinue);
  const field = findAll(tree, (p) => p.placeholder === copy.confirmWord && typeof p.onChangeText === 'function')[0];
  act(() => {
    (field.props.onChangeText as (v: string) => void)(copy.confirmWord);
  });
  press(tree, copy.confirmButton);
}

beforeEach(async () => {
  mockDelete.mockReset();
  mockDispatch.mockReset();
  mockShowToast.mockReset();
  await act(() => setQueueAccount('user-a'));
});

afterEach(async () => {
  await act(() => setQueueAccount(null));
});

test.each(['answer', 'fail'] as const)("A's delete (%s) after B signed in: B is told nothing and stays signed in", async (end) => {
  const request = await deleteHeld();
  await act(() => setQueueAccount('user-b'));
  await request[end]();
  expect(mockShowToast).not.toHaveBeenCalled();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test.each([
  ['in the same account', 'user-a'],
  ['after its own sign-out', null],
] as const)("A's delete answered %s: deleted is told and the purge runs", async (_label, accountThen) => {
  const request = await deleteHeld();
  await act(() => setQueueAccount(accountThen));
  await request.answer();
  expect(mockShowToast).toHaveBeenCalledWith({ message: copy.deleted, tone: 'success' });
  expect(mockDispatch).toHaveBeenCalledWith({ type: 'ACCOUNT_DELETED' });
});

test("A's delete failing in the same account is told", async () => {
  const request = await deleteHeld();
  await request.fail();
  expect(mockShowToast).toHaveBeenCalledWith({ message: copy.failed, tone: 'error' });
  expect(mockDispatch).not.toHaveBeenCalled();
});

test.each(['answer', 'fail'] as const)("B signing in during A's delete (%s) sees no spinner and can delete their own account", async (end) => {
  const request = await deleteHeld();
  await act(() => setQueueAccount('user-b'));
  expect(buttonWithTitle(request.tree, copy.continue)).toBeDefined();
  expect(buttonWithTitle(request.tree, en.common.cancel)!.props.disabled).toBe(false);

  mockDelete.mockResolvedValueOnce(undefined);
  confirm(request.tree);
  expect(mockDelete).toHaveBeenCalledTimes(2);
  await act(async () => {});
  expect(mockDispatch).toHaveBeenCalledTimes(1);

  await request[end]();
  expect(mockShowToast).toHaveBeenCalledTimes(1);
  expect(mockDispatch).toHaveBeenCalledTimes(1);
});
