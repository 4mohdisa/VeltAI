/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide", "customExportConditions": ["require", "react-native"]}
 */
// PHASE4_ROWS.md row 31: the Gym tab's month calendar pages one whole month at a time from
// the 31st, so a short month is neither skipped nor repeated, and it never pages past this
// month. Mounts the real screen, stores and API client; fetch is mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GymLogScreen from '@/app/(tabs)/gym';
import { useFoodStore } from '@/lib/data/foodStore';
import { useGymStore } from '@/lib/data/gymStore';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen, tapHost } from './helpers';

jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonList: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const STREAK = { current_streak: 0, longest_streak: 0, total_days: 0, last_gym_date: null, freeze_used: false, last_freeze_date: null };
const MONTHS = ['December', 'January', 'February', 'March', 'April'];

let reads: string[];
let tree: ReturnType<typeof renderScreen>;

const settle = () =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(1000);
  });
const has = (text: string) => findAll(tree, (p) => [p.children].flat().join('') === text).length > 0;
const shown = (titles = MONTHS) => titles.filter(has);
const nextDisabled = () =>
  findAll(tree, (p) => p.accessibilityLabel === en.calendar.nextMonth)[0].props.accessibilityState.disabled as boolean;
async function page(label: string) {
  reads = [];
  tapHost(tree, label);
  await settle();
}

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 2, 31, 12, 0) });
  useFoodStore.getState().reset();
  useGymStore.getState().reset();
  reads = [];
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async (url: string) => {
    const { pathname, search } = new URL(url);
    reads.push(`${pathname}${search}`);
    return { ok: true, status: 200, json: async () => ({ data: pathname === '/api/gym/streak' ? STREAK : pathname === '/api/gym/sessions' ? [] : null, error: null }) };
  });
});
afterEach(() => {
  act(() => tree.unmount());
  jest.useRealTimers();
});

test('from 31 March, back lands on February then January, and forward stops at March', async () => {
  tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GymLogScreen />
    </SafeAreaProvider>,
  );
  await settle();
  expect(shown()).toEqual(['March']);
  expect(nextDisabled()).toBe(true);

  await page(en.calendar.previousMonth);
  expect(shown()).toEqual(['February']);
  expect(reads).toContain('/api/gym/sessions?from=2026-02-01&to=2026-02-28');
  expect(nextDisabled()).toBe(false);

  await page(en.calendar.previousMonth);
  expect(shown()).toEqual(['January']);
  expect(reads).toContain('/api/gym/sessions?from=2026-01-01&to=2026-01-31');

  await page(en.calendar.nextMonth);
  expect(shown()).toEqual(['February']);
  await page(en.calendar.nextMonth);
  expect(shown()).toEqual(['March']);
  expect(nextDisabled()).toBe(true);

  await page(en.calendar.nextMonth);
  expect(shown()).toEqual(['March']);
  expect(reads.filter((r) => r.startsWith('/api/gym/sessions?from=2026-04'))).toEqual([]);
});

// Round 1651: from 31 May 2028 back across a 30 day April, the leap February and the year
// boundary, then forward again. Each month reads its own first to last day; another year's
// month carries its year in the title.
test('from 31 May 2028, paging crosses April, the leap February and December 2027, each month read whole', async () => {
  jest.setSystemTime(new Date(2028, 4, 31, 12, 0));
  useFoodStore.getState().reset();
  const titles = ['December 2027', 'January', 'February', 'March', 'April', 'May'];
  tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GymLogScreen />
    </SafeAreaProvider>,
  );
  await settle();
  expect(shown(titles)).toEqual(['May']);

  const back: [string, string][] = [
    ['April', 'from=2028-04-01&to=2028-04-30'],
    ['March', 'from=2028-03-01&to=2028-03-31'],
    ['February', 'from=2028-02-01&to=2028-02-29'],
    ['January', 'from=2028-01-01&to=2028-01-31'],
    ['December 2027', 'from=2027-12-01&to=2027-12-31'],
  ];
  for (const [title, range] of back) {
    await page(en.calendar.previousMonth);
    expect({ title: shown(titles), read: reads.includes(`/api/gym/sessions?${range}`) }).toEqual({ title: [title], read: true });
  }

  const forward: [string, string][] = [
    ['January', 'from=2028-01-01&to=2028-01-31'],
    ['February', 'from=2028-02-01&to=2028-02-29'],
    ['March', 'from=2028-03-01&to=2028-03-31'],
    ['April', 'from=2028-04-01&to=2028-04-30'],
    ['May', 'from=2028-05-01&to=2028-05-31'],
  ];
  for (const [title, range] of forward) {
    await page(en.calendar.nextMonth);
    expect({ title: shown(titles), read: reads.includes(`/api/gym/sessions?${range}`) }).toEqual({ title: [title], read: true });
  }
  expect(nextDisabled()).toBe(true);
});
