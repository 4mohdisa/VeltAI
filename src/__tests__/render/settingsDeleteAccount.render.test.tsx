// PHASE4_ROWS.md Row 4: the Settings Delete account flow. It confirms before
// any call (and warns that a subscription is not cancelled), Cancel makes no
// call, confirming calls DELETE /api/profile once, success hands off to the
// ACCOUNT_DELETED sign-out purge, and a 502 shows a plain error and keeps the
// user signed in. The subscription note links to Apple's subscription settings,
// and the final step's prompt shows DELETE in bold. The API client
// is mocked, not the screen.
import { Linking, Platform, StyleSheet } from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import DeleteAccountScreen from '@/app/profile/delete-account';
import { APPLE_SUBSCRIPTIONS_URL, openManageSubscription } from '@/lib/billing/subscriptionLinks';
import { closeQueueSession } from '@/lib/offline/queue';
import { type } from '@/lib/design/tokens';
import { act, allText, buttonWithTitle, findAll, renderScreen, unmountAll } from './helpers';

const mockDelete = jest.fn();
const mockDispatch = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();
const mockCanGoBack = jest.fn(() => true);
const mockShowToast = jest.fn();

jest.mock('@/lib/api', () => ({
  api: { profile: { delete: () => mockDelete() } },
  ApiError: jest.requireActual('@/lib/api').ApiError,
}));

jest.mock('@/lib/auth/appState', () => ({
  useAppState: () => ({ dispatch: mockDispatch }),
}));

jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useNavigation: () => ({ addListener: () => () => undefined }),
  router: { back: () => mockBack(), replace: (href: string) => mockReplace(href), canGoBack: () => mockCanGoBack() },
}));

jest.mock('@/components/display/toastStore', () => ({
  showToast: (...args: unknown[]) => mockShowToast(...args),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

function render() {
  return renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <DeleteAccountScreen />
    </SafeAreaProvider>,
  );
}

type Tree = ReturnType<typeof render>;

function press(tree: Tree, title: string) {
  act(() => {
    (buttonWithTitle(tree, title)!.props.onPress as () => void)();
  });
}

/** Steps through both confirmations and types DELETE; returns the final press. */
function reachFinalStep(tree: Tree): () => Promise<void> {
  press(tree, 'Continue');
  press(tree, 'I understand, continue');
  const field = findAll(tree, (p) => p.placeholder === 'DELETE' && typeof p.onChangeText === 'function')[0];
  act(() => {
    (field.props.onChangeText as (v: string) => void)('DELETE');
  });
  return async () => {
    await act(async () => {
      (buttonWithTitle(tree, 'Delete account')!.props.onPress as () => void)();
    });
  };
}

/** The text a node renders, its nested Text children joined in order. */
function textOf(node: ReactTestInstance): string {
  return node.children.map((c) => (typeof c === 'string' ? c : textOf(c))).join('');
}

/** Host nodes (the rendered element, not the AppText wrapper) that read exactly `text`. */
function hostTextsReading(root: ReactTestInstance, text: string): ReactTestInstance[] {
  return root.findAll((n) => typeof n.type === 'string' && textOf(n) === text);
}

const fontWeightOf = (node: ReactTestInstance) => StyleSheet.flatten(node.props.style).fontWeight;

// A delete that succeeds is held for its session, which the sign-out purge (mocked here) ends;
// each test starts in a session of its own, as the next sign-in does.
beforeEach(async () => {
  mockDelete.mockReset();
  mockDispatch.mockReset();
  mockBack.mockReset();
  mockReplace.mockReset();
  mockCanGoBack.mockReset().mockReturnValue(true);
  mockShowToast.mockReset();
  await closeQueueSession();
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('confirmation comes first, and the subscription warning before the final step', () => {
  const tree = render();
  expect(allText(tree)).toContain('This permanently deletes your account and all of your data');
  expect(mockDelete).not.toHaveBeenCalled();
  press(tree, 'Continue');
  expect(allText(tree)).toContain('does not cancel an active subscription');
  expect(allText(tree)).toContain('Subscriptions');
  expect(mockDelete).not.toHaveBeenCalled();
});

test('the subscription note links to Apple subscription settings', () => {
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  const tree = render();
  press(tree, 'Continue');
  expect(allText(tree)).toContain('Deleting your account does not cancel an active subscription.');
  press(tree, 'Manage subscription');
  expect(openURL).toHaveBeenCalledWith('https://apps.apple.com/account/subscriptions');
  expect(mockDelete).not.toHaveBeenCalled();
});

test.each([
  ['ios', true],
  ['android', false],
] as const)('on %s the Manage subscription button shown is %s, and the note always shows', (os, shown) => {
  jest.replaceProperty(Platform, 'OS', os);
  const tree = render();
  press(tree, 'Continue');
  expect(allText(tree)).toContain('Deleting your account does not cancel an active subscription.');
  expect(buttonWithTitle(tree, 'Manage subscription') !== undefined).toBe(shown);
});

test('openManageSubscription opens the Apple subscriptions URL, and reports a link that fails', async () => {
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  expect(APPLE_SUBSCRIPTIONS_URL).toBe('https://apps.apple.com/account/subscriptions');
  await expect(openManageSubscription()).resolves.toBe(true);
  expect(openURL).toHaveBeenCalledWith('https://apps.apple.com/account/subscriptions');
  openURL.mockRejectedValue(new Error('no handler'));
  await expect(openManageSubscription()).resolves.toBe(false);
});

test('Cancel leaves without calling the API', () => {
  const tree = render();
  press(tree, 'Cancel');
  expect(mockBack).toHaveBeenCalledTimes(1);
  expect(mockDelete).not.toHaveBeenCalled();
});

// Row 31 round 672: Cancel goes back past the step guard, so two taps in one frame went
// back twice and closed the screen behind Delete Account as well.
test('two Cancel taps in the same frame go back once', () => {
  const tree = render();
  const onPress = buttonWithTitle(tree, 'Cancel')!.props.onPress as () => void;
  act(() => {
    onPress();
    onPress();
  });
  expect(mockBack).toHaveBeenCalledTimes(1);
});

// Opened with nothing behind it (a link, a restored app), Cancel used to call goBack on an
// empty stack and do nothing, leaving the user in the delete flow.
test('Cancel with nothing to go back to lands on Profile', () => {
  mockCanGoBack.mockReturnValue(false);
  const tree = render();
  press(tree, 'Cancel');
  expect(mockReplace).toHaveBeenCalledWith('/profile');
  expect(mockBack).not.toHaveBeenCalled();
  expect(mockDelete).not.toHaveBeenCalled();
});

test('confirming calls DELETE /api/profile once and success signs out', async () => {
  mockDelete.mockResolvedValue({ deleted: true });
  const tree = render();
  await reachFinalStep(tree)();
  expect(mockDelete).toHaveBeenCalledTimes(1);
  expect(mockDispatch).toHaveBeenCalledWith({ type: 'ACCOUNT_DELETED' });
});

test('a 502 shows a plain error, never the server text, and does not sign out', async () => {
  const { ApiError } = jest.requireActual<typeof import('@/lib/api')>('@/lib/api');
  mockDelete.mockRejectedValue(new ApiError(502, 'could not delete the account with the sign-in provider — try again'));
  const tree = render();
  await reachFinalStep(tree)();
  expect(mockDelete).toHaveBeenCalledTimes(1);
  expect(mockShowToast).toHaveBeenCalledWith({
    message: "Couldn't delete your account. Check your connection and try again.",
    tone: 'error',
  });
  expect(mockDispatch).not.toHaveBeenCalled();
  expect(buttonWithTitle(tree, 'Delete account')!.props.loading).toBe(false);
});

test('two presses in the same moment send one delete, and a failed one can be retried', async () => {
  const { ApiError } = jest.requireActual<typeof import('@/lib/api')>('@/lib/api');
  let fail!: (e: Error) => void;
  mockDelete.mockReturnValueOnce(new Promise((_, reject) => (fail = reject))).mockResolvedValueOnce({ deleted: true });
  const tree = render();
  reachFinalStep(tree);
  const onPress = buttonWithTitle(tree, 'Delete account')!.props.onPress as () => void;
  act(() => {
    onPress();
    onPress();
  });
  expect(mockDelete).toHaveBeenCalledTimes(1);

  await act(async () => fail(new ApiError(502, 'try again')));
  await act(async () => (buttonWithTitle(tree, 'Delete account')!.props.onPress as () => void)());
  expect(mockDelete).toHaveBeenCalledTimes(2);
  expect(mockDispatch).toHaveBeenCalledWith({ type: 'ACCOUNT_DELETED' });
});

test('a screen opened again while a delete runs shows it, sends no second delete and signs out once', async () => {
  let succeed!: (body: { deleted: boolean }) => void;
  mockDelete.mockReturnValueOnce(new Promise((resolve) => (succeed = resolve))).mockResolvedValue({ deleted: true });
  await reachFinalStep(render())();
  expect(mockDelete).toHaveBeenCalledTimes(1);
  unmountAll();

  const again = render();
  await act(async () => (buttonWithTitle(again, 'Delete account')!.props.onPress as () => void)());
  expect(mockDelete).toHaveBeenCalledTimes(1);
  expect(buttonWithTitle(again, 'Delete account')!.props.loading).toBe(true);

  await act(async () => succeed({ deleted: true }));
  expect(mockShowToast).toHaveBeenCalledTimes(1);
  expect(mockShowToast).toHaveBeenCalledWith({ message: 'Your account has been deleted.', tone: 'success' });
  expect(mockDispatch).toHaveBeenCalledTimes(1);
  expect(mockDispatch).toHaveBeenCalledWith({ type: 'ACCOUNT_DELETED' });
});

// Round 1560: it opened at the first step, with no spinner and Cancel greyed out for no reason shown.
test('a screen opened again while a delete runs opens on the running delete', async () => {
  mockDelete.mockReturnValueOnce(new Promise(() => undefined));
  await reachFinalStep(render())();
  unmountAll();

  const again = render();
  expect(buttonWithTitle(again, 'Continue')).toBeUndefined();
  expect(buttonWithTitle(again, 'Delete account')!.props.loading).toBe(true);
});

test('the final step asks to type DELETE, with only DELETE in bold', () => {
  const tree = render();
  press(tree, 'Continue');
  press(tree, 'I understand, continue');
  const [prompt] = hostTextsReading(tree.root, 'Type DELETE to confirm.');
  expect(prompt).toBeDefined();
  const word = hostTextsReading(prompt, 'DELETE');
  expect(word).toHaveLength(1);
  expect(fontWeightOf(word[0])).toBe(type.bodyBold.fontWeight);
  expect(fontWeightOf(prompt)).toBe(type.body.fontWeight);
});
