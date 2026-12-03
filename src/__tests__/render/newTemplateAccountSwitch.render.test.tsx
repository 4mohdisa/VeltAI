// PHASE4_ROWS.md row 31, hunt round 1039: what is typed on the workout builder
// (src/app/gym/new-template.tsx) belongs to the account it was typed under. When another
// account signs in directly, the form starts afresh and its Save sends nothing of the last
// account's. Same api and router mocks as newTemplate.render.test.tsx; the real queue
// tells of the account.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import NewTemplateScreen from '@/app/gym/new-template';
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

test("A's typed workout goes when B signs in, and B's Save sends nothing of it", async () => {
  await setQueueAccount('user-a');
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NewTemplateScreen />
    </SafeAreaProvider>,
  );
  await settle();
  const nameField = () => findAll(tree, (p) => p.label === en.food.nameField && typeof p.onChangeText === 'function')[0];
  act(() => (nameField().props.onChangeText as (text: string) => void)("A's plan"));

  await act(() => setQueueAccount('user-b'));
  await settle();
  expect(queueAccount()).toBe('user-b');
  expect(nameField().props.value).not.toBe("A's plan");

  await act(async () => (buttonWithTitle(tree, en.gymNewTemplate.save)!.props.onPress as () => void)());
  await settle();
  expect(mockUpdateTemplate).not.toHaveBeenCalled();
});
