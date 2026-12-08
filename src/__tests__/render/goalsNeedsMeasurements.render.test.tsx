// PHASE4_ROWS.md row 42, Goals screen (src/app/profile/goals.tsx) for a user with
// no measurements and no goals row. It showed the calorie floor and 0 g protein as
// if computed; it now shows Add your measurements with a link to the measurements
// screen, in en, es and fr. A user with measurements still sees the targets card.
// Row 31: with nothing to start from, Set my own is off, so no zero target is stored.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import GoalsScreen from '@/app/profile/goals';
import { ApiError } from '@/lib/api';
import { useUserStore } from '@/lib/data/userStore';
import i18n from '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import es from '@/lib/i18n/locales/es.json';
import fr from '@/lib/i18n/locales/fr.json';
import { useSettingsStore } from '@/lib/settings/store';
import { act, allText, buttonWithTitle, findAll, renderScreen } from './helpers';

const mockGetGoals = jest.fn();
jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return { ...actual, api: { ...actual.api, goals: { get: (...args: unknown[]) => mockGetGoals(...args) } } };
});

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

async function renderGoals() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GoalsScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  return tree;
}

/** The figures in the calorie, macro and fibre fields. */
const figures = (tree: Awaited<ReturnType<typeof renderGoals>>) =>
  findAll(tree, (p) => typeof p.value === 'string' && /^\d+$/.test(p.value)).map((n) => n.props.value as string);

beforeEach(() => {
  useSettingsStore.getState().reset();
  mockGetGoals.mockReset().mockRejectedValue(new ApiError(404, 'no goals set'));
});

afterAll(async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
});

test('no measurements: Set my own is off until there is a recommendation to start from', async () => {
  const setMyOwn = (tree: Awaited<ReturnType<typeof renderGoals>>) =>
    findAll(tree, (p) => p.accessibilityLabel === en.goals.custom && typeof p.onPress === 'function')[0];

  useUserStore.getState().setProfile({ age: 0, heightCm: 0, weightKg: 0 });
  expect(setMyOwn(await renderGoals()).props.disabled).toBe(true);

  useUserStore.getState().setProfile({ age: 30, sex: 'male', heightCm: 180, weightKg: 80, goal: 'consistency' });
  expect(setMyOwn(await renderGoals()).props.disabled).toBe(false);
});

describe.each([
  ['en', en],
  ['es', es],
  ['fr', fr],
])('%s', (lang, locale) => {
  beforeEach(async () => {
    await act(async () => {
      await i18n.changeLanguage(lang);
    });
  });

  test('no measurements: Add your measurements links to them, and no target is shown', async () => {
    useUserStore.getState().setProfile({ age: 0, heightCm: 0, weightKg: 0 });
    const tree = await renderGoals();
    const text = allText(tree);
    expect(text).toContain(locale.goals.needsMeasurements.title);
    expect(text).toContain(locale.goals.needsMeasurements.message);
    expect(text).not.toContain(locale.goals.dailyCalories);
    expect(figures(tree)).toEqual([]);

    const add = buttonWithTitle(tree, locale.goals.needsMeasurements.action);
    await act(async () => {
      (add!.props.onPress as () => void)();
    });
    expect(router.push).toHaveBeenCalledWith('/onboarding/measurements');
  });

  test('with measurements the targets card shows the derived protein', async () => {
    useUserStore.getState().setProfile({ age: 30, sex: 'male', heightCm: 180, weightKg: 80, goal: 'consistency' });
    const tree = await renderGoals();
    const text = allText(tree);
    expect(text).toContain(locale.goals.dailyCalories);
    expect(text).not.toContain(locale.goals.needsMeasurements.title);
    expect(figures(tree)).toContain('144'); // 80 kg x 1.8 g/kg
  });
});
