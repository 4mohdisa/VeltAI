// PHASE4_ROWS.md row 31: Send on Help and feedback (src/app/profile/feedback.tsx) shows its
// spinner only on the next render, so a second tap in the same frame reaches the handler
// too. It must not post the report twice, show two toasts or go back two screens.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FeedbackScreen from '@/app/profile/feedback';
import { useToastStore } from '@/components/display/toastStore';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests, setQueueAccount } from '@/lib/offline/queue';
import { act, findAll, renderScreen, unmountAll } from './helpers';

const mockPost = jest.fn();

jest.mock('@/lib/api', () => ({
  api: { feedback: { post: (...args: unknown[]) => mockPost(...args), list: async () => [] } },
}));

jest.mock('@/components/display/LoadingSkeleton', () => ({ SkeletonList: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

let held: (() => void)[] = [];

beforeEach(async () => {
  await __resetForTests();
  await setQueueAccount('user-a');
  useToastStore.setState({ current: null });
  jest.mocked(router.back).mockClear();
  held = [];
  mockPost.mockReset().mockImplementation(() => new Promise((resolve) => held.push(() => resolve({ id: 'fb_1' }))));
});

afterEach(async () => {
  held.splice(0).forEach((answer) => answer());
  await settle();
  unmountAll();
  await act(() => setQueueAccount(null));
});

test('two taps on Send in the same frame post the report once, with one toast', async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FeedbackScreen />
    </SafeAreaProvider>,
  );
  await settle();
  const byLabel = (label: string, role?: string) =>
    findAll(tree, (p) => p.accessibilityLabel === label && (role === undefined || p.accessibilityRole === role))[0];
  act(() => byLabel(en.feedback.categoryBug, 'button').props.onPress());
  act(() => byLabel(en.feedback.messageLabel).props.onChangeText('The scan froze'));

  const toasts: string[] = [];
  const stop = useToastStore.subscribe((s, prev) => {
    if (s.current && s.current !== prev.current) toasts.push(s.current.message);
  });
  const press = byLabel(en.feedback.send, 'button').props.onPress as () => void;
  act(() => {
    press();
    press();
  });
  expect(mockPost).toHaveBeenCalledTimes(1);

  held.splice(0).forEach((answer) => answer());
  await settle();
  stop();
  expect(toasts).toEqual([en.feedback.sent]);
  expect(router.back).toHaveBeenCalledTimes(1);
});
