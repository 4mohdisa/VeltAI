// PHASE4_ROWS.md row 2.4 (and row 15), Goals screen (src/app/profile/goals.tsx)
// read states. @/lib/api is mocked at the boundary, so the real useGoals runs.
// In en, es and fr: a read still running shows no targets card and no notice; a
// failed read shows the load failure and its Retry reads again; a read with data
// shows the server's targets. A failed read is not "no measurements": with no
// measurements on the device it shows the load failure alone, never Add your
// measurements, because the read that would say so did not land.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GoalsScreen from '@/app/profile/goals';
import { useUserStore } from '@/lib/data/userStore';
import i18n from '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import es from '@/lib/i18n/locales/es.json';
import fr from '@/lib/i18n/locales/fr.json';
import { useSettingsStore } from '@/lib/settings/store';
import { act, allText, findAll, renderScreen } from './helpers';

const mockGetGoals = jest.fn();
jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  // The weight history read answers empty, so the goals read is the only one that can fail here.
  return {
    ...actual,
    api: { ...actual.api, goals: { get: (...args: unknown[]) => mockGetGoals(...args) }, bodyWeight: { list: async () => [] } },
  };
});

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

async function renderGoals() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GoalsScreen />
    </SafeAreaProvider>,
  );
  await settle();
  return tree;
}

beforeEach(() => {
  useSettingsStore.getState().reset();
  mockGetGoals.mockReset();
});

afterAll(async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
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

  test('while the read runs, neither the targets card nor the notice shows', async () => {
    mockGetGoals.mockReturnValue(new Promise(() => {}));
    const text = allText(await renderGoals());
    expect(text).not.toContain(locale.goals.dailyCalories);
    expect(text).not.toContain(locale.goals.loadFailed);
  });

  test('a failed read shows the load failure and Retry reads again', async () => {
    mockGetGoals.mockRejectedValue(new Error('Network request failed'));
    const tree = await renderGoals();
    expect(allText(tree)).toContain(locale.goals.loadFailed);
    expect(mockGetGoals).toHaveBeenCalledTimes(1);

    const retry = findAll(tree, (p) => p.accessibilityLabel === locale.common.tryAgain && typeof p.onPress === 'function')[0];
    expect(retry).toBeDefined();
    await act(async () => {
      (retry.props.onPress as () => void)();
    });
    await settle();
    expect(mockGetGoals).toHaveBeenCalledTimes(2);
  });

  test('a failed read with no measurements on the device shows the failure, not Add your measurements', async () => {
    const seeded = useUserStore.getState().profile;
    useUserStore.getState().setProfile({ age: 0, heightCm: 0, weightKg: 0 });
    try {
      mockGetGoals.mockRejectedValue(new Error('Network request failed'));
      const tree = await renderGoals();
      const text = allText(tree);
      expect(text).toContain(locale.goals.loadFailed);
      expect(text).not.toContain(locale.goals.needsMeasurements.title);
      expect(text).not.toContain(locale.goals.dailyCalories);
      expect(findAll(tree, (p) => typeof p.value === 'string' && /^\d+$/.test(p.value))).toHaveLength(0);
    } finally {
      act(() => useUserStore.getState().setProfile(seeded));
    }
  });

  test('a read with data shows the server targets', async () => {
    mockGetGoals.mockResolvedValue({ calorie_target: 2345, protein_target: 151, carb_target: 222, fat_target: 77, fibre_target: 31 });
    const tree = await renderGoals();
    const text = allText(tree);
    expect(text).toContain(locale.goals.dailyCalories);
    expect(text).not.toContain(locale.goals.loadFailed);
    const values = findAll(tree, (p) => typeof p.value === 'string').map((n) => n.props.value as string);
    expect(values).toEqual(expect.arrayContaining(['2345', '151', '222', '77', '31']));
  });
});

// The targets the device holds stay on screen while Try again reads; the skeleton is only
// for a first read. It used to stand in for the held card until the retry ended.
test('Try again after a failed read keeps the targets card on screen, without the notice', async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
  mockGetGoals.mockRejectedValue(new Error('Network request failed'));
  const tree = await renderGoals();
  expect(allText(tree)).toContain(en.goals.dailyCalories);
  expect(allText(tree)).toContain(en.goals.loadFailed);

  mockGetGoals.mockReturnValue(new Promise(() => {}));
  const retry = findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function')[0];
  await act(async () => {
    (retry.props.onPress as () => void)();
  });
  expect(allText(tree)).toContain(en.goals.dailyCalories);
  expect(allText(tree)).not.toContain(en.goals.loadFailed);
});
