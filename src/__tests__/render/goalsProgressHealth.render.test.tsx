// Row 39: Apple Health body mass in Your progress on the Goals screen
// (src/app/profile/goals.tsx). Read through the mock Health provider, only while
// the Apple Health setting is on, and marked as from Health only when it was read.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GoalsScreen from '@/app/profile/goals';
import { HEALTH_BODY_MASS_DAYS } from '@/lib/data/useHealthBodyMass';
import { useUserStore } from '@/lib/data/userStore';
import { addDays, fromIso, isoDate } from '@/lib/date/localDate';
import { getHealthProvider } from '@/lib/health';
import { __setMockHealth, mockHealthProvider } from '@/lib/health/mockProvider';
import en from '@/lib/i18n/locales/en.json';
import { useSettingsStore } from '@/lib/settings/store';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, allText, findAll, renderScreen } from './helpers';

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const json = (data: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => ({ data, error: null }) });

// Days are counted back from today, so the fixtures stay inside the 90 days read.
const day = (ago: number) => addDays(isoDate(), -ago);
/** The first moment of that device day, so today's sample is never later than the read's end. */
const sample = (ago: number, kg: number) => ({ at: fromIso(day(ago)).toISOString(), kg });
const logged = (ago: number, weight: number) => ({
  id: `w${ago}`, user_id: 'u1', date: day(ago), weight, unit: 'kg', notes: null, created_at: fromIso(day(ago)).toISOString(),
});

let weights: unknown[];
const readBodyMass = jest.spyOn(mockHealthProvider, 'readBodyMass');

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

const render = async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GoalsScreen />
    </SafeAreaProvider>,
  );
  await settle();
  return tree;
};
type Tree = Awaited<ReturnType<typeof render>>;

const line = (tree: Tree) => findAll(tree, (p) => typeof p.points === 'string' && p.vectorEffect === 'non-scaling-stroke')[0];
const xs = (tree: Tree) => (line(tree).props.points as string).split(' ').map((pair) => Number(pair.split(',')[0]));

beforeEach(() => {
  weights = [];
  readBodyMass.mockClear();
  __setMockHealth({ bodyMass: [sample(10, 83), sample(5, 82.5), sample(0, 82)] });
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string) => json(url.includes('/api/body-weight') ? weights : {}));
  useSettingsStore.getState().reset();
  useUserStore.getState().resetProfile();
  useOnboardingStore.getState().reset();
});

test('the Apple Health setting is off by default, and off again after sign-out', () => {
  expect(useSettingsStore.getState().appleHealthEnabled).toBe(false);
  useSettingsStore.getState().setAppleHealthEnabled(true);
  useSettingsStore.getState().reset();
  expect(useSettingsStore.getState().appleHealthEnabled).toBe(false);
});

test('switch off: Health is not read, though it is granted and has samples, and nothing is marked as from Health', async () => {
  await getHealthProvider().requestRead(['bodyMass']);
  weights = [logged(4, 83), logged(1, 82)];
  const tree = await render();

  expect(readBodyMass).not.toHaveBeenCalled();
  expect(xs(tree)).toHaveLength(2);
  expect(allText(tree)).not.toContain(en.goals.progress.fromHealth);
});

test('switch on and granted: the last 90 days are read once, drawn as the trend and marked as from Health', async () => {
  await getHealthProvider().requestRead(['bodyMass']);
  useSettingsStore.getState().setAppleHealthEnabled(true);
  const tree = await render();

  expect(readBodyMass).toHaveBeenCalledTimes(1);
  const { start, end } = readBodyMass.mock.calls[0][0];
  expect(isoDate(start)).toBe(day(HEALTH_BODY_MASS_DAYS));
  expect(start.getHours()).toBe(0);
  expect(isoDate(end)).toBe(day(0));
  expect(xs(tree)).toEqual([0, 50, 100]);
  const text = allText(tree);
  expect(text).toContain('82 kg');
  expect(text).toContain(en.goals.progress.fromHealth);
});

test('switch on: a sample older than 90 days is not part of the trend', async () => {
  __setMockHealth({ bodyMass: [sample(HEALTH_BODY_MASS_DAYS + 1, 90), sample(10, 83), sample(0, 82)] });
  await getHealthProvider().requestRead(['bodyMass']);
  useSettingsStore.getState().setAppleHealthEnabled(true);
  const tree = await render();

  expect(xs(tree)).toEqual([0, 100]);
});

test('switch on but not granted: the read gives nothing, so only logged weights show and nothing is marked as from Health', async () => {
  useSettingsStore.getState().setAppleHealthEnabled(true);
  weights = [logged(4, 83), logged(1, 82)];
  const tree = await render();

  expect(readBodyMass).toHaveBeenCalledTimes(1);
  expect(xs(tree)).toHaveLength(2);
  expect(allText(tree)).not.toContain(en.goals.progress.fromHealth);
});

test('switch on: a logged weight replaces the Health sample of its day, and the other days stay from Health', async () => {
  await getHealthProvider().requestRead(['bodyMass']);
  useSettingsStore.getState().setAppleHealthEnabled(true);
  weights = [logged(0, 80.5)];
  const tree = await render();

  expect(xs(tree)).toEqual([0, 50, 100]);
  const text = allText(tree);
  expect(text).toContain('80.5 kg');
  expect(text).not.toContain('82 kg');
  expect(text).toContain(en.goals.progress.fromHealth);
});

test('switch on: when every day has a logged weight, nothing is marked as from Health', async () => {
  await getHealthProvider().requestRead(['bodyMass']);
  useSettingsStore.getState().setAppleHealthEnabled(true);
  weights = [logged(10, 84), logged(5, 83), logged(0, 80.5)];
  const tree = await render();

  expect(xs(tree)).toEqual([0, 50, 100]);
  expect(allText(tree)).not.toContain(en.goals.progress.fromHealth);
});

test('switch on: a Health read that fails leaves the logged weights on the chart', async () => {
  readBodyMass.mockRejectedValueOnce(new Error('HealthKit unavailable'));
  useSettingsStore.getState().setAppleHealthEnabled(true);
  weights = [logged(4, 83), logged(1, 82)];
  const tree = await render();

  expect(xs(tree)).toHaveLength(2);
  expect(allText(tree)).not.toContain(en.goals.progress.loadFailed);
  expect(allText(tree)).not.toContain(en.goals.progress.fromHealth);
});
