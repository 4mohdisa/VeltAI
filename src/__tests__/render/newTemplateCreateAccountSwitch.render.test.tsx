// PHASE4_ROWS.md row 31, hunt round 1049: the create path of the workout builder
// (src/app/gym/new-template.tsx). A's new workout save is held, B signs in directly, then
// A's save fails: B sees no error. Round 1061: a failure with A still signed in tells A.
// Round 1070: A's save succeeding after B signs in shows B no saved toast and leaves B on the screen.
// Round 1075: A's save succeeding with A still signed in tells A and leaves the screen.
// The update path is covered in newTemplateAccountSwitch.render.test.tsx; this file has no
// route `id`, so Save creates.
// The real queue tells of the account, and the screen reads it through useSyncExternalStore.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import NewTemplateScreen from '@/app/gym/new-template';
import { useToastStore } from '@/components/display/toastStore';
import type { PlannedValues } from '@/components/gym/PlannedValuesForm';
import type { ExerciseLibraryItem } from '@/lib/api';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

const mockCreateTemplate = jest.fn();
jest.mock('@/lib/api', () => ({
  api: {
    gym: {
      getTemplates: () => Promise.resolve([]),
      createTemplate: (...args: unknown[]) => mockCreateTemplate(...args),
      getExercises: () => Promise.resolve([]),
    },
  },
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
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

const EXERCISE: ExerciseLibraryItem = {
  id: 'ex1',
  name: 'Lateral Raise',
  muscle_group_primary: 'shoulders',
  muscle_groups_secondary: [],
  category: 'isolation',
  exercise_type: 'strength',
  equipment: 'dumbbell',
  difficulty: 'beginner',
  description: '',
  met_value: 3,
};
const PLANNED: PlannedValues = { sets: 3, reps: 12, weight: 10, weight_unit: 'kg' };

/** A names a new workout, picks one exercise and taps Save; the create request is held. */
async function heldSaveByA(): Promise<{ succeed: () => void; fail: (e: Error) => void }> {
  let succeed: () => void = () => undefined;
  let fail: (e: Error) => void = () => undefined;
  mockCreateTemplate.mockClear().mockReturnValueOnce(
    new Promise<void>((resolve, reject) => {
      succeed = resolve;
      fail = reject;
    }),
  );
  useToastStore.getState().dismiss();
  await setQueueAccount('user-a');
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NewTemplateScreen />
    </SafeAreaProvider>,
  );
  await settle();
  const nameField = findAll(tree, (p) => p.label === en.food.nameField && typeof p.onChangeText === 'function')[0];
  act(() => (nameField.props.onChangeText as (text: string) => void)("A's plan"));
  const picker = findAll(tree, (p) => typeof p.onPick === 'function')[0];
  act(() => (picker.props.onPick as (ex: ExerciseLibraryItem, planned: PlannedValues) => void)(EXERCISE, PLANNED));
  // Not awaited: the held save would never let the press settle.
  await act(async () => {
    (buttonWithTitle(tree, en.gymNewTemplate.save)!.props.onPress as () => void)();
  });
  expect(mockCreateTemplate).toHaveBeenCalledTimes(1);
  return { succeed, fail };
}

test("A's new workout save failing while A is still signed in tells A", async () => {
  const { fail } = await heldSaveByA();
  await act(async () => fail(new Error('Network request failed')));
  await settle();
  expect(useToastStore.getState().current?.message).toBe(en.gymNewTemplate.saveFailed);
});

test("A's new workout save failing after B signs in shows B no error", async () => {
  const { fail } = await heldSaveByA();
  await act(() => setQueueAccount('user-b'));
  await act(async () => fail(new Error('Network request failed')));
  await settle();
  expect(useToastStore.getState().current?.message).not.toBe(en.gymNewTemplate.saveFailed);
});

test("A's new workout save succeeding while A is still signed in tells A", async () => {
  const { succeed } = await heldSaveByA();
  jest.mocked(router.back).mockClear();
  await act(async () => succeed());
  await settle();
  expect(useToastStore.getState().current?.message).toBe(en.gymSession.saved);
  expect(router.back).toHaveBeenCalledTimes(1);
});

test("A's new workout save succeeding after B signs in shows B no saved toast", async () => {
  const { succeed } = await heldSaveByA();
  jest.mocked(router.back).mockClear();
  await act(() => setQueueAccount('user-b'));
  await act(async () => succeed());
  await settle();
  expect(mockCreateTemplate).toHaveBeenCalledTimes(1);
  expect(useToastStore.getState().current?.message).not.toBe(en.gymSession.saved);
  expect(router.back).not.toHaveBeenCalled();
});
