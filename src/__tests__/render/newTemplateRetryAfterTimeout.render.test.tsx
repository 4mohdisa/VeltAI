// PHASE4_ROWS.md row 31, round 1407: a new workout (src/app/gym/new-template.tsx) whose
// save times out after the server saved it is not saved again by Save. The server takes
// no Idempotency-Key for templates, so the retry first looks for a workout by this name
// that was not there before the first try. Round 1443: a rename between the tries is
// matched by any name the draft was sent with. api.gym is a small in-memory server.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import NewTemplateScreen from '@/app/gym/new-template';
import { useToastStore } from '@/components/display/toastStore';
import type { PlannedValues } from '@/components/gym/PlannedValuesForm';
import type { ExerciseLibraryItem, WorkoutTemplate } from '@/lib/api';
import en from '@/lib/i18n/locales/en.json';
import type { TemplateInput } from '@/lib/types';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

const mockServer = { templates: [] as WorkoutTemplate[], timeOutAfterSave: false };
const mockCreateTemplate = jest.fn(async (input: TemplateInput) => {
  const saved = {
    id: `tpl_${mockServer.templates.length + 1}`,
    name: input.name,
    exercises: [],
  } as unknown as WorkoutTemplate;
  mockServer.templates.push(saved);
  if (mockServer.timeOutAfterSave) {
    mockServer.timeOutAfterSave = false;
    throw new Error('Request timed out');
  }
  return saved;
});
jest.mock('@/lib/api', () => ({
  api: {
    gym: {
      getTemplates: async () => [...mockServer.templates],
      createTemplate: (input: TemplateInput) => mockCreateTemplate(input),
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

/** A new workout named `name` with one exercise; returns a tap on Save and a rename. */
async function draft(name: string): Promise<{ save: () => Promise<void>; rename: (to: string) => void }> {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NewTemplateScreen />
    </SafeAreaProvider>,
  );
  await settle();
  const rename = (to: string) => {
    const nameField = findAll(tree, (p) => p.label === en.food.nameField && typeof p.onChangeText === 'function')[0];
    act(() => (nameField.props.onChangeText as (text: string) => void)(to));
  };
  rename(name);
  const picker = findAll(tree, (p) => typeof p.onPick === 'function')[0];
  act(() => (picker.props.onPick as (ex: ExerciseLibraryItem, planned: PlannedValues) => void)(EXERCISE, PLANNED));
  const save = async () => {
    await act(async () => (buttonWithTitle(tree, en.gymNewTemplate.save)!.props.onPress as () => void)());
    await settle();
  };
  return { save, rename };
}

beforeEach(async () => {
  mockServer.templates = [];
  mockServer.timeOutAfterSave = false;
  mockCreateTemplate.mockClear();
  jest.mocked(router.back).mockClear();
  useToastStore.getState().dismiss();
  await setQueueAccount('user-a');
});

test('Save again after a timeout the server had saved leaves one workout and says it is saved', async () => {
  const { save } = await draft('Push day');
  mockServer.timeOutAfterSave = true;

  await save();
  expect(useToastStore.getState().current?.message).toBe(en.gymNewTemplate.saveFailed);
  expect(router.back).not.toHaveBeenCalled();

  await save();
  expect(mockServer.templates.map((tpl) => tpl.name)).toEqual(['Push day']);
  expect(mockCreateTemplate).toHaveBeenCalledTimes(1);
  expect(useToastStore.getState().current?.message).toBe(en.gymSession.saved);
  expect(router.back).toHaveBeenCalledTimes(1);
});

test('a workout of the same name saved before this draft does not stop the draft saving', async () => {
  mockServer.templates = [{ id: 'old', name: 'Push day', exercises: [] } as unknown as WorkoutTemplate];
  const { save } = await draft('Push day');

  await save();
  expect(mockServer.templates.map((tpl) => tpl.id)).toEqual(['old', 'tpl_2']);
  expect(useToastStore.getState().current?.message).toBe(en.gymSession.saved);
});

test('a rename between a timeout the server had saved and Save again does not save a second workout', async () => {
  const { save, rename } = await draft('Push day');
  mockServer.timeOutAfterSave = true;

  await save();
  rename('Push day A');
  await save();
  expect(mockServer.templates).toHaveLength(1);
  expect(mockCreateTemplate).toHaveBeenCalledTimes(1);
  expect(router.back).toHaveBeenCalledTimes(1);
});
