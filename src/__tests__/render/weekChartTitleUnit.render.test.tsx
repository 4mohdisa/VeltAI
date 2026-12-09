// PHASE4_ROWS.md row 31: the This week detail (src/app/dashboard/week.tsx) names its intake
// chart after the energy unit, in the title and in the chart's spoken summary: "Calories eaten"
// in kcal, "Kilojoules eaten" in kJ. Both used to say "Calories eaten" over kJ figures. The real useEnergyRange hook runs against a mocked API
// client, as in weekUnit.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import WeekDetailScreen from '@/app/dashboard/week';
import { lastNDates } from '@/lib/data/energyRange';
import { useSettingsStore } from '@/lib/settings/store';
import type { EnergyBalance, WeeklyEnergyBalance } from '@/lib/types';
import { act, findAll, renderScreen } from './helpers';

const mockGetWeek = jest.fn();
jest.mock('@/lib/api', () => ({
  api: {
    energy: { getWeek: (...args: unknown[]) => mockGetWeek(...args) },
  },
}));

jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonCard: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const TODAY = '2026-09-13';
const day = (date: string): EnergyBalance => ({
  date,
  calories_in: 2000,
  calories_out_bmr: 1500,
  calories_out_exercise: 300,
  calories_out_total: 1800,
  net_balance: 200,
  target: 2100,
  variance: -100,
  status: 'surplus',
});
/** The server's answer for the seven days ending on `end`. */
const weekTo = (end: string): WeeklyEnergyBalance => ({
  days: lastNDates(end, 7).map(day),
  weekly_average_in: 2000,
  weekly_average_out: 1800,
  weekly_net: 200,
});

const screen = () => (
  <SafeAreaProvider initialMetrics={METRICS}>
    <WeekDetailScreen />
  </SafeAreaProvider>
);
type Tree = ReturnType<typeof renderScreen>;
/** Chart titles on screen: the spoken chart summary also says "eaten", so match whole text nodes. */
const titled = (tree: Tree, title: string) => findAll(tree, (p) => p.children === title).length > 0;
/** The spoken summaries of the charts on screen. */
const summaries = (tree: Tree) => [
  ...new Set(findAll(tree, (p) => typeof p.summary === 'string').map((n) => n.props.summary as string)),
];
const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(`${TODAY}T12:00:00`), doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'setInterval', 'queueMicrotask'] });
  mockGetWeek.mockImplementation((end: string) => Promise.resolve(weekTo(end)));
});
afterEach(() => {
  jest.useRealTimers();
  useSettingsStore.getState().reset();
});

test('the intake chart title follows the energy unit: calories in kcal, kilojoules in kJ', async () => {
  useSettingsStore.getState().setUnit('energy', 'kcal');
  const tree = renderScreen(screen());
  await settle();
  expect(titled(tree, 'Calories eaten')).toBe(true);
  expect(titled(tree, 'Kilojoules eaten')).toBe(false);

  act(() => useSettingsStore.getState().setUnit('energy', 'kJ'));
  act(() => tree.update(screen())); // a fresh element, so React does not skip the render

  // Was still "Calories eaten", over figures in kJ.
  expect(titled(tree, 'Kilojoules eaten')).toBe(true);
  expect(titled(tree, 'Calories eaten')).toBe(false);
});

test('the intake chart spoken summary follows the energy unit too', async () => {
  useSettingsStore.getState().setUnit('energy', 'kcal');
  const tree = renderScreen(screen());
  await settle();
  // 2,000 kcal a day on a scale 16 percent above it: 2,320 kcal, or 9,707 kJ.
  expect(summaries(tree)).toContain('Calories eaten on each of the last 14 days, scale up to 2,320 kcal.');

  act(() => useSettingsStore.getState().setUnit('energy', 'kJ'));
  act(() => tree.update(screen())); // a fresh element, so React does not skip the render

  // Was "Calories eaten on each of the last 14 days, scale up to 9,707 kJ."
  expect(summaries(tree)).toContain('Kilojoules eaten on each of the last 14 days, scale up to 9,707 kJ.');
  expect(summaries(tree).filter((line) => line.startsWith('Calories'))).toEqual([]);
});
