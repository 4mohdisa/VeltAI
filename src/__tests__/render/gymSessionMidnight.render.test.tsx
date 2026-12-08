/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide", "customExportConditions": ["require", "react-native"]}
 */
// PHASE4_ROWS.md row 31: the gym session screen left open past midnight reads the sessions
// up to the new day, and prefills its sets from that day's. Mounts the real screen, hooks and
// API client with a fake clock and timers, in Adelaide; fetch and AppState are mocked.
import { AppState } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GymSessionScreen from '@/app/gym/session';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonList: () => null }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useNavigation: () => ({ addListener: jest.fn(() => jest.fn()) }),
  usePathname: () => '/gym/session',
  useFocusEffect: () => undefined,
  Href: {},
}));

const DAY = '2026-12-01';
const NEXT = '2026-12-02';
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const PLAN = {
  day_of_week: 2,
  day_name: 'Tuesday',
  is_rest_day: false,
  template: { id: 't1', name: 'Push', estimated_duration_minutes: 45 },
  exercises: [
    {
      id: 'te1',
      exercise: { id: 'ex1', name: 'Bench Press', exercise_type: 'strength' },
      planned_sets: 3,
      planned_reps: 8,
      planned_weight: 60,
      planned_weight_unit: 'kg',
    },
  ],
  already_checked_in: false,
  session_id: null,
};
const session = (date: string, weight: number) => ({
  id: `s-${date}`,
  user_id: 'u1',
  date,
  name: 'Push',
  notes: null,
  duration_minutes: 50,
  created_at: date,
  exercises: [{ id: `e-${date}`, session_id: `s-${date}`, name: 'Bench Press', sets: 4, reps: 6, weight, weight_unit: 'kg', rest_seconds: null, notes: null }],
});
const SESSIONS = [session('2026-11-20', 72.5), session(NEXT, 80)];

let reads: string[];
let tree: ReturnType<typeof renderScreen>;

function answer(url: string): unknown {
  const { pathname, searchParams } = new URL(url);
  if (pathname === '/api/gym/today') return PLAN;
  if (pathname === '/api/gym/sessions') return SESSIONS.filter((s) => s.date <= (searchParams.get('to') ?? ''));
  return [];
}
const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
const sessionReads = () => reads.filter((r) => r.startsWith('/api/gym/sessions'));
/** Press Log, and the weight the first set is prefilled with. */
function firstSetWeight() {
  act(() => (buttonWithTitle(tree, en.gymSession.log)!.props.onPress as () => void)());
  return findAll(tree, (p) => p.accessibilityLabel === 'Set 1 weight')[0]
    .findAll((n) => typeof n.props.children === 'string')
    .map((n) => n.props.children as string)[0];
}

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 1, 23, 50) });
  jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: () => undefined });
  reads = [];
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async (url: string) => {
    const { pathname, search } = new URL(url);
    reads.push(`${pathname}${search}`);
    return { ok: true, status: 200, json: async () => ({ data: answer(url), error: null }) };
  });
});
afterEach(() => {
  act(() => tree.unmount());
  jest.restoreAllMocks();
  jest.useRealTimers();
});

async function open() {
  tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GymSessionScreen />
    </SafeAreaProvider>,
  );
  await pass(1000);
  expect(sessionReads()).toEqual([`/api/gym/sessions?from=2026-09-03&to=${DAY}`]);
}

test('before midnight the sets prefill from the last session up to that day', async () => {
  await open();
  expect(firstSetWeight()).toBe('72.5');
});

test("after midnight the sessions up to the new day are read, and the sets prefill from that day's", async () => {
  await open();
  reads = [];
  await pass(10 * 60_000);
  expect(sessionReads()).toEqual([`/api/gym/sessions?from=2026-09-04&to=${NEXT}`]);
  expect(firstSetWeight()).toBe('80');
});
