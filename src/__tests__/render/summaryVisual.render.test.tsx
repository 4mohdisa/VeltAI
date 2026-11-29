// Row 28 (visual regression), Summary tab: src/app/(tabs)/index.tsx rendered
// whole in its data, loading, error and empty states. The data state is also
// rendered in dark mode and at a larger text size.
//
// The read hooks are mocked by module path with fixed rows, so a snapshot is a
// function of the components alone. New snapshots are read by hand; existing
// ones are never regenerated.
import { Dimensions, useColorScheme, type ScaledSize } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import type { ReactTestRenderer, ReactTestRendererJSON } from 'react-test-renderer';

import type { GymSession } from '@/lib/api';
import DashboardScreen from '@/app/(tabs)/index';
import type { useDashboard, useFibreConsumed } from '@/lib/data';
import type { useEnergyWeek } from '@/lib/data/energy';
import type { useGymRange } from '@/lib/data/gymRange';
import { LARGE_TEXT_THRESHOLD } from '@/lib/design/tokens';
import en from '@/lib/i18n/locales/en.json';
import { mockMacros, mockPlan, mockStreak } from '@/lib/mock/data';
import type { EnergyBalance } from '@/lib/types';
import { findAll, renderScreen } from './helpers';

type Reads = {
  dashboard: Pick<ReturnType<typeof useDashboard>, 'foodLoading' | 'foodError' | 'gymLoading' | 'gymError'> & {
    data: Pick<ReturnType<typeof useDashboard>['data'], 'streak' | 'macros' | 'plan'>;
  };
  fibre: ReturnType<typeof useFibreConsumed>;
  energy: Pick<ReturnType<typeof useEnergyWeek>, 'week' | 'loading'>;
  gym: Pick<ReturnType<typeof useGymRange>, 'sessions' | 'loading' | 'error'>;
};

let mockReads: Reads;

jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useDashboard: () => ({ ...mockReads.dashboard, refetch: jest.fn(), refetchFood: jest.fn(), refetchGym: jest.fn() }),
  useFibreConsumed: () => mockReads.fibre,
  useServerEntitlement: () => null,
}));
jest.mock('@/lib/data/energy', () => ({
  ...jest.requireActual('@/lib/data/energy'),
  useEnergyWeek: () => ({ ...mockReads.energy, refetch: jest.fn() }),
}));
jest.mock('@/lib/data/gymRange', () => ({
  ...jest.requireActual('@/lib/data/gymRange'),
  useGymRange: () => ({ ...mockReads.gym, dates: [], refetch: jest.fn() }),
}));
// The brief and its own loading state are read from the network.
jest.mock('@/components/ai', () => ({ MorningBriefCard: () => null }));
// Named host elements: the animation is left out, the size stays in the snapshot.
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: 'Skeleton', SkeletonCard: 'SkeletonCard' }));
jest.mock('@/components/display/StreakFlame', () => ({ StreakFlame: 'StreakFlame' }));

/** Tuesday, with the six days before it in the same energy window. */
const NOW = new Date(2026, 8, 8, 12, 0, 0);
const DATES = ['2026-09-02', '2026-09-03', '2026-09-04', '2026-09-05', '2026-09-06', '2026-09-07', '2026-09-08'];

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const emptyDay = (date: string): EnergyBalance => ({
  date,
  calories_in: 0,
  calories_out_bmr: null,
  calories_out_exercise: 0,
  calories_out_total: null,
  net_balance: null,
  target: null,
  variance: null,
  status: 'no_target',
});

// The third day has no computed burn, so a gap is drawn. The last is mockMacros' day.
const dataDay = (date: string, i: number): EnergyBalance => {
  if (i === 2) return { ...emptyDay(date), calories_in: 1700 };
  const eaten = i === 6 ? mockMacros.calories.consumed : 1800 + i * 40;
  const target = mockMacros.calories.target;
  return {
    ...emptyDay(date),
    calories_in: eaten,
    calories_out_bmr: 1600,
    calories_out_exercise: 200,
    calories_out_total: 1800,
    net_balance: eaten - 1800,
    target,
    variance: eaten - target,
    status: 'deficit',
  };
};

const session = (id: string, date: string, minutes: number | null): GymSession => ({
  id,
  user_id: 'u1',
  date,
  name: 'Push day',
  notes: null,
  duration_minutes: minutes,
  created_at: `${date}T09:00:00Z`,
});

const weekOfDays = (days: EnergyBalance[]): Reads['energy']['week'] => ({
  days,
  weekly_average_in: 0,
  weekly_average_out: 0,
  weekly_net: 0,
});

const LOADED = { foodLoading: false, foodError: null, gymLoading: false, gymError: null };
const DATA: Reads = {
  dashboard: { data: { streak: mockStreak, macros: mockMacros, plan: mockPlan }, ...LOADED },
  fibre: mockMacros.fibre.consumed,
  energy: { week: weekOfDays(DATES.map(dataDay)), loading: false },
  gym: { sessions: [session('s1', DATES[5], 52), session('s2', DATES[6], null)], loading: false, error: false },
};

const LOADING: Reads = {
  ...DATA,
  dashboard: { ...DATA.dashboard, foodLoading: true, gymLoading: true },
  energy: { week: null, loading: true },
  gym: { sessions: [], loading: true, error: false },
};

const OFFLINE = new Error('Network request failed');
const ERROR: Reads = {
  ...DATA,
  dashboard: { ...DATA.dashboard, foodError: OFFLINE, gymError: OFFLINE },
  energy: { week: null, loading: false },
  gym: { sessions: [], loading: false, error: true },
};

const notEaten = (macro: keyof typeof mockMacros) => ({ ...mockMacros[macro], consumed: 0 });

const EMPTY: Reads = {
  dashboard: {
    data: {
      streak: { ...mockStreak, current: 0, longest: 0, totalGymDays: 0 },
      macros: {
        calories: notEaten('calories'),
        protein: notEaten('protein'),
        carbs: notEaten('carbs'),
        fat: notEaten('fat'),
        fibre: notEaten('fibre'),
      },
      plan: [],
    },
    ...LOADED,
  },
  fibre: null,
  energy: { week: weekOfDays(DATES.map(emptyDay)), loading: false },
  gym: { sessions: [], loading: false, error: false },
};

const setFontScale = (fontScale: number) => {
  const size: ScaledSize = { width: METRICS.frame.width, height: METRICS.frame.height, scale: 3, fontScale };
  Dimensions.set({ window: size, screen: size });
};

function renderSummary(reads: Reads): ReactTestRenderer {
  mockReads = reads;
  return renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <DashboardScreen />
    </SafeAreaProvider>,
  );
}

// The ScrollView's refreshControl is left as a raw element whose fiber is
// circular, so it cannot be printed. It is never a host node of its own.
function dropRefreshControl(node: ReactTestRendererJSON | string) {
  if (typeof node === 'string') return;
  delete node.props.refreshControl;
  node.children?.forEach(dropRefreshControl);
}

function hostTree(tree: ReactTestRenderer) {
  const json = tree.toJSON();
  [json ?? []].flat().forEach(dropRefreshControl);
  return json;
}

const hasText = (tree: ReactTestRenderer, text: string) => findAll(tree, (p) => p.children === text).length > 0;
const hasLabel = (tree: ReactTestRenderer, label: string) => findAll(tree, (p) => p.accessibilityLabel === label).length > 0;

const streakLine = (count: number) => en.dashboard.dayStreak_other.replace('{{count}}', String(count));

function expectData(tree: ReactTestRenderer) {
  expect(hasText(tree, en.dashboard.summaryTitle)).toBe(true);
  expect(hasText(tree, streakLine(mockStreak.current))).toBe(true);
  expect(hasText(tree, en.dashboard.todaysPlan)).toBe(true);
  expect(hasLabel(tree, en.addMenu.logGymSession)).toBe(true);
  expect(hasText(tree, en.dashboard.streakLoadError)).toBe(false);
}

beforeEach(() => {
  jest.useFakeTimers({ now: NOW });
  setFontScale(1);
});

afterEach(() => {
  jest.mocked(useColorScheme).mockReturnValue('light');
  jest.useRealTimers();
});

describe('Summary tab', () => {
  test('data, light', () => {
    const tree = renderSummary(DATA);
    expectData(tree);
    expect(hostTree(tree)).toMatchSnapshot();
  });

  test('data, dark', () => {
    jest.mocked(useColorScheme).mockReturnValue('dark');
    const tree = renderSummary(DATA);
    expectData(tree);
    expect(hostTree(tree)).toMatchSnapshot();
  });

  test('data, larger text', () => {
    setFontScale(LARGE_TEXT_THRESHOLD);
    const tree = renderSummary(DATA);
    expectData(tree);
    expect(hostTree(tree)).toMatchSnapshot();
  });

  test('loading', () => {
    const tree = renderSummary(LOADING);
    expect(hasLabel(tree, en.dashboard.streakLoading)).toBe(true);
    expect(hasText(tree, en.workoutsWeek.loading)).toBe(true);
    expect(hasLabel(tree, en.addMenu.logGymSession)).toBe(false);
    expect(hostTree(tree)).toMatchSnapshot();
  });

  test('error', () => {
    const tree = renderSummary(ERROR);
    expect(hasText(tree, en.dashboard.streakLoadError)).toBe(true);
    expect(hasText(tree, en.nutrition.macrosLoadFailed)).toBe(true);
    expect(hasText(tree, en.dashboard.energyBalance.loadFailed)).toBe(true);
    expect(hasText(tree, en.dashboard.weekCardLoadFailed)).toBe(true);
    expect(hasText(tree, en.workoutsWeek.loadFailed)).toBe(true);
    expect(hasText(tree, en.gym.loadFailed)).toBe(true);
    expect(hasLabel(tree, en.addMenu.logGymSession)).toBe(false);
    expect(hostTree(tree)).toMatchSnapshot();
  });

  test('empty', () => {
    const tree = renderSummary(EMPTY);
    expect(hasText(tree, streakLine(0))).toBe(true);
    expect(hasText(tree, en.workoutsWeek.noSessions)).toBe(true);
    expect(hasText(tree, en.dashboard.todaysPlan)).toBe(false);
    expect(hostTree(tree)).toMatchSnapshot();
  });
});
