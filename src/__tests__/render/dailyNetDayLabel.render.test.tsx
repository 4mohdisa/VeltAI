// PHASE4_ROWS.md row 31: the This week detail (src/app/dashboard/week.tsx). Each Daily net
// day button tells VoiceOver the day and its net in the energy unit; a day without a net
// says so. The label used to be the weekday alone ("Tue"). The real useEnergyRange hook runs
// against a mocked API client, as in weekChartTitleUnit.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import WeekDetailScreen from '@/app/dashboard/week';
import { lastNDates } from '@/lib/data/energyRange';
import en from '@/lib/i18n/locales/en.json';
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

// Sun 13 Sep 2026: this week is Mon 7 to Sun 13. Tue 8 is a 150 kcal deficit, Wed 9 has no
// net the server could compute, every other day is a 200 kcal surplus.
const TODAY = '2026-09-13';
const NET: Record<string, number | null> = { '2026-09-08': -150, '2026-09-09': null };
const day = (date: string): EnergyBalance => {
  const net = date in NET ? NET[date] : 200;
  return {
    date,
    calories_in: 2000,
    calories_out_bmr: net == null ? null : 1500,
    calories_out_exercise: 300,
    calories_out_total: net == null ? null : 2000 - net,
    net_balance: net,
    target: 2100,
    variance: -100,
    status: 'surplus',
  };
};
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
/** The In & out and Net switch above the chart: the screen's other pressables with a selected state. */
const MODE_LABELS = [en.dashboard.inAndOut, en.dashboard.net];
/** The seven day buttons' labels, Monday first. */
const dayLabels = (tree: Tree) => [
  ...new Set(
    findAll(tree, (p) => typeof p.onPress === 'function' && (p.accessibilityState as { selected?: boolean })?.selected !== undefined)
      .map((n) => n.props.accessibilityLabel as string)
      .filter((label) => !MODE_LABELS.includes(label)),
  ),
];

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(`${TODAY}T12:00:00`), doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'setInterval', 'queueMicrotask'] });
  mockGetWeek.mockImplementation((end: string) => Promise.resolve(weekTo(end)));
});
afterEach(() => {
  jest.useRealTimers();
  useSettingsStore.getState().reset();
});

test('each Daily net day button names its day and net, in the energy unit', async () => {
  useSettingsStore.getState().setUnit('energy', 'kcal');
  const tree = renderScreen(screen());
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  // Was ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].
  expect(dayLabels(tree)).toEqual([
    'Mon: +200 kcal net',
    'Tue: -150 kcal net',
    'Wed: no net computed',
    'Thu: +200 kcal net',
    'Fri: +200 kcal net',
    'Sat: +200 kcal net',
    'Sun: +200 kcal net',
  ]);

  act(() => useSettingsStore.getState().setUnit('energy', 'kJ'));
  act(() => tree.update(screen())); // a fresh element, so React does not skip the render

  // 200 kcal is 837 kJ and 150 kcal is 628 kJ.
  expect(dayLabels(tree).slice(0, 3)).toEqual(['Mon: +837 kJ net', 'Tue: -628 kJ net', 'Wed: no net computed']);
});
