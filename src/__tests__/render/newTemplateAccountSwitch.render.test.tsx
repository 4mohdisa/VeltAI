// PHASE4_ROWS.md row 31, hunt round 1039: what is typed on the workout builder
// (src/app/gym/new-template.tsx) belongs to the account it was typed under. When another
// account signs in directly, the form starts afresh and its Save sends nothing of the last
// account's. Same api and router mocks as newTemplate.render.test.tsx; the real queue
// tells of the account. Rounds 1046 and 1047: a save that fails or succeeds after the
// switch shows B nothing and leaves B's screen where it is.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import NewTemplateScreen from '@/app/gym/new-template';
import { useToastStore } from '@/components/display/toastStore';
import en from '@/lib/i18n/locales/en.json';
import { queueAccount, setQueueAccount } from '@/lib/offline/queue';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

const mockUpdateTemplate = jest.fn();
jest.mock('@/lib/api', () => ({
  api: {
    gym: {
      // A's workout; B is not its owner, so B's read of it is refused.
      getTemplate: () =>
        jest.requireActual('@/lib/offline/queue').queueAccount() === 'user-a'
          ? Promise.resolve({ name: 'Push day', estimated_duration_minutes: 45, exercises: [] })
          : Promise.reject(new Error('not found')),
      createTemplate: jest.fn(),
      updateTemplate: (...args: unknown[]) => mockUpdateTemplate(...args),
      getExercises: () => Promise.resolve([]),
    },
  },
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({ id: 't1' }),
  usePathname: () => '/gym/new-template',
  Href: {},
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonCard: () => null, SkeletonList: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

type Tree = ReturnType<typeof renderScreen>;
const nameField = (tree: Tree) =>
  findAll(tree, (p) => p.label === en.food.nameField && typeof p.onChangeText === 'function')[0];
// Not awaited: a held save would never let the press settle.
const pressSave = (tree: Tree) =>
  act(async () => {
    (buttonWithTitle(tree, en.gymNewTemplate.save)!.props.onPress as () => void)();
  });

// A opens their workout and types a new name over it.
async function typedByA(): Promise<Tree> {
  await setQueueAccount('user-a');
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NewTemplateScreen />
    </SafeAreaProvider>,
  );
  await settle();
  act(() => (nameField(tree).props.onChangeText as (text: string) => void)("A's plan"));
  return tree;
}

test("A's typed workout goes when B signs in, and B's Save sends nothing of it", async () => {
  const tree = await typedByA();

  await act(() => setQueueAccount('user-b'));
  await settle();
  expect(queueAccount()).toBe('user-b');
  expect(nameField(tree).props.value).not.toBe("A's plan");

  await pressSave(tree);
  await settle();
  expect(mockUpdateTemplate).not.toHaveBeenCalled();
});

test("A's save failing after B signs in shows B no error", async () => {
  let fail: (e: Error) => void = () => undefined;
  mockUpdateTemplate.mockReturnValueOnce(new Promise((_, reject) => (fail = reject)));
  useToastStore.getState().dismiss();
  const tree = await typedByA();
  await pressSave(tree);
  expect(mockUpdateTemplate).toHaveBeenCalledTimes(1);

  await act(() => setQueueAccount('user-b'));
  await act(async () => fail(new Error('Network request failed')));
  await settle();
  expect(useToastStore.getState().current?.message).not.toBe(en.gymNewTemplate.saveFailed);
});

test("A's save succeeding after B signs in shows B nothing and stays put", async () => {
  let succeed: () => void = () => undefined;
  mockUpdateTemplate.mockClear().mockReturnValueOnce(new Promise<void>((resolve) => (succeed = resolve)));
  useToastStore.getState().dismiss();
  jest.mocked(router.back).mockClear();
  const tree = await typedByA();
  await pressSave(tree);
  expect(mockUpdateTemplate).toHaveBeenCalledTimes(1);

  await act(() => setQueueAccount('user-b'));
  await act(async () => succeed());
  await settle();
  expect(useToastStore.getState().current?.message).not.toBe(en.gymNewTemplate.updated);
  expect(router.back).not.toHaveBeenCalled();
});
