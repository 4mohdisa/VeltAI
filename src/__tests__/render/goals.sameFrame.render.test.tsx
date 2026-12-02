// PHASE4_ROWS.md row 31: Goal then Activity tapped in the same frame on the Goals screen
// (src/app/profile/goals.tsx). Both rows are disabled only on the next render, and each
// save reads the stored plan before the other lands, so two saves would each send the
// other row's old value and the last one would undo the first. One save runs; the next
// change, once it lands, keeps the goal it saved.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GoalsScreen from '@/app/profile/goals';
import { useToastStore } from '@/components/display/toastStore';
import { useUserStore } from '@/lib/data/userStore';
import en from '@/lib/i18n/locales/en.json';
import { useSettingsStore } from '@/lib/settings/store';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const ONBOARDING = { completed: true, age: 30, sex: 'male', height: 178, height_unit: 'cm', weight: 82, weight_unit: 'kg', activity_level: 'moderate', goal: 'lose' };
const GOALS_ROW = {
  id: 'g1', user_id: 'u1', calorie_target: 2222, protein_target: 150, carb_target: 220, fat_target: 70, fibre_target: 30,
  weight_goal: 'lose', target_weight: null, weight_unit: 'kg', activity_level: 'moderate', source: 'onboarding',
};
const PROFILE_ROW = { id: 'u1', display_name: 'Test', email: 'test@example.com', avatar_url: null };

type Init = { method?: string; body?: string };
const json = (data: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => ({ data, error: null }) });

let putBodies: Record<string, unknown>[];

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};
const render = () =>
  renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GoalsScreen />
    </SafeAreaProvider>,
  );
type Tree = ReturnType<typeof render>;
const tapOf = (tree: Tree, label: string) =>
  findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onPress === 'function')[0].props.onPress as () => void;

beforeEach(() => {
  putBodies = [];
  useSettingsStore.getState().reset();
  useUserStore.getState().resetProfile();
  useToastStore.getState().dismiss();
  useOnboardingStore.getState().reset();
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string, init?: Init) => {
    if (url.includes('/api/goals') && init?.method === 'PUT') {
      const body = JSON.parse(init.body ?? '{}') as Record<string, unknown>;
      putBodies.push(body);
      return json({ ...GOALS_ROW, ...body });
    }
    if (url.includes('/api/goals')) return json(GOALS_ROW);
    if (url.includes('/api/onboarding')) return json(ONBOARDING);
    if (url.includes('/api/profile')) return json(PROFILE_ROW);
    return json({});
  });
});

test('Goal then Activity in the same frame saves once, and the next change keeps the new goal', async () => {
  const tree = render();
  await settle();
  await settle();

  const gain = tapOf(tree, en.goals.plan.goalOptions.muscle);
  const light = tapOf(tree, en.goals.plan.activityOptions.light);
  await act(async () => {
    gain();
    light();
  });
  await settle();
  await settle();

  expect(putBodies).toEqual([expect.objectContaining({ weight_goal: 'muscle', activity_level: 'moderate' })]);
  expect(useUserStore.getState().profile).toMatchObject({ goal: 'muscle', activityLevel: 'moderate' });

  await act(async () => tapOf(tree, en.goals.plan.activityOptions.light)());
  await settle();
  await settle();

  expect(putBodies[1]).toMatchObject({ weight_goal: 'muscle', activity_level: 'light' });
  expect(useUserStore.getState().profile).toMatchObject({ goal: 'muscle', activityLevel: 'light' });
});
