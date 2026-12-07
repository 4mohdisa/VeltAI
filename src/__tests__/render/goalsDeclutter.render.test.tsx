// PHASE4_ROWS.md row 34, Goals declutter (src/app/profile/goals.tsx), in en, es
// and fr and in every read state (loading, error, empty, needs measurements,
// data): the Targets toggle reads Recommended and Custom with one short line for
// the chosen mode, no targets string says AI, training days read 0, 1 to 2, 3 to
// 4 and 5+, and every segmented control keeps one font size with no shrink to fit.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GoalsScreen from '@/app/profile/goals';
import { ApiError } from '@/lib/api';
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
  return { ...actual, api: { ...actual.api, goals: { get: (...args: unknown[]) => mockGetGoals(...args) } } };
});

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 375, height: 667 },
  insets: { top: 20, left: 0, right: 0, bottom: 0 },
};

type Tree = ReturnType<typeof renderScreen>;

async function renderGoals(): Promise<Tree> {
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

const MEASURED = { age: 30, heightCm: 180, weightKg: 80 };
const NO_BODY = { age: 0, heightCm: 0, weightKg: 0 };
const NO_ROW = () => Promise.reject(new ApiError(404, 'no goals set'));
const ROW = { calorie_target: 2345, protein_target: 151, carb_target: 222, fat_target: 77, fibre_target: 31 };

type Locale = typeof en;
/** State, the goals read, the body measurements, and text only that state shows. */
const STATES: [string, () => Promise<unknown>, typeof MEASURED, (l: Locale) => string][] = [
  ['loading', () => new Promise(() => {}), MEASURED, (l) => l.goals.plan.trainingDays],
  ['error', () => Promise.reject(new Error('Network request failed')), MEASURED, (l) => l.goals.loadFailed],
  ['empty (no goals row yet)', NO_ROW, MEASURED, (l) => l.goals.dailyCalories],
  ['needs measurements', NO_ROW, NO_BODY, (l) => l.goals.needsMeasurements.title],
  ['data', () => Promise.resolve(ROW), MEASURED, (l) => l.goals.dailyCalories],
];

/** The segmented controls on the screen (SegmentedField's props carry `options`). */
const segmented = (tree: Tree) => findAll(tree, (p) => Array.isArray(p.options) && typeof p.onChange === 'function');

/** Characters that fit one line of a segment on a 375 pt iPhone: the compact label
 *  is 13 pt semibold (about 7 pt a character); a four way track leaves about 80 pt
 *  a segment and a two way track about 165 pt. */
const lineBudget = (segments: number) => (segments === 2 ? 22 : 11);

beforeEach(() => {
  useSettingsStore.getState().reset();
  useUserStore.getState().resetProfile();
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
] as [string, Locale][])('%s', (lang, locale) => {
  beforeEach(async () => {
    await act(async () => {
      await i18n.changeLanguage(lang);
    });
  });

  test.each(STATES)('%s: decluttered controls and copy', async (_, read, body, marker) => {
    mockGetGoals.mockImplementation(read);
    useUserStore.getState().setProfile(body);
    const tree = await renderGoals();
    const text = allText(tree);

    expect(text).toContain(marker(locale));
    expect(text).toContain(locale.goals.recommendedHint);
    expect(text).not.toContain(locale.goals.customHint);
    expect(text).not.toMatch(/\b(AI|IA)\b|l’IA/);

    const controls = segmented(tree);
    expect(controls.length).toBeGreaterThanOrEqual(4);
    for (const control of controls) {
      expect(control.props.compact).toBe(true);
      const options = control.props.options as { label: string }[];
      for (const { label } of options) expect([label, label.length <= lineBudget(options.length)]).toEqual([label, true]);
    }
    expect(findAll(tree, (p) => p.adjustsFontSizeToFit === true)).toHaveLength(0);
  });

  test('Targets reads Recommended and Custom, Custom shows its own line and the reset reads Reset to recommended', async () => {
    mockGetGoals.mockResolvedValue(ROW);
    const tree = await renderGoals();
    const toggle = segmented(tree).find((c) => (c.props.options as { value: string }[]).some((o) => o.value === 'custom'))!;
    expect((toggle.props.options as { label: string }[]).map((o) => o.label)).toEqual([locale.goals.recommended, locale.goals.custom]);

    await act(async () => {
      (toggle.props.onChange as (v: string) => void)('custom');
    });
    const text = allText(tree);
    expect(text).toContain(locale.goals.customHint);
    expect(text).not.toContain(locale.goals.recommendedHint);
    expect(findAll(tree, (p) => p.title === locale.goals.resetToRecommended)).not.toHaveLength(0);
  });

  test('training days read 0, 1 to 2, 3 to 4 and 5+ under Training days per week', async () => {
    mockGetGoals.mockResolvedValue(ROW);
    const tree = await renderGoals();
    const days = segmented(tree).find((c) => c.props.label === locale.goals.plan.trainingDays)!;
    expect((days.props.options as { label: string }[]).map((o) => o.label)).toEqual(
      Object.values(locale.goals.plan.trainingDaysOptions),
    );
  });
});
