/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide"}
 */
// PHASE4_ROWS.md row 31: useLocalDay moves on at local midnight, on a 23 or 25 hour day
// too, and on a return to the foreground. Fake clock and timers; AppState is mocked.
// Adelaide's clocks go forward on 4 October 2026 and back on 4 April 2027.
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

import { useLocalDay } from '@/lib/data/useLocalDay';

const mockListeners = new Set<(state: string) => void>();
jest.mock('react-native', () => ({
  AppState: {
    addEventListener: (_event: string, listener: (state: string) => void) => {
      mockListeners.add(listener);
      return { remove: () => mockListeners.delete(listener) };
    },
  },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const HOUR = 3_600_000;
let tree: ReactTestRenderer;
let seen: string[];

function Probe() {
  seen.push(useLocalDay());
  return null;
}
function mountAt(now: Date) {
  jest.useFakeTimers({ now });
  seen = [];
  act(() => {
    tree = TestRenderer.create(<Probe />);
  });
}
const pass = (ms: number) => act(() => jest.advanceTimersByTime(ms));
const appState = (state: string) => act(() => mockListeners.forEach((listener) => listener(state)));
const day = () => seen[seen.length - 1];

afterEach(() => {
  act(() => tree.unmount());
  jest.useRealTimers();
});

test('the day changes at midnight, not before, and again at the next one, on one timer', () => {
  mountAt(new Date(2026, 10, 30, 23, 50));
  expect([day(), jest.getTimerCount()]).toEqual(['2026-11-30', 1]);
  pass(10 * 60_000 - 1);
  expect(seen).toEqual(['2026-11-30']);
  pass(1);
  expect([day(), jest.getTimerCount()]).toEqual(['2026-12-01', 1]);
  pass(24 * HOUR - 1);
  expect(day()).toBe('2026-12-01');
  pass(1);
  expect([seen, jest.getTimerCount()]).toEqual([['2026-11-30', '2026-12-01', '2026-12-02'], 1]);
});

test.each([
  ['clocks go forward: 23 hours', new Date(2026, 9, 4), 23, '2026-10-04', '2026-10-05'],
  ['clocks go back: 25 hours', new Date(2027, 3, 4), 25, '2027-04-04', '2027-04-05'],
])('%s', (_name, start, hours, date, next) => {
  expect(new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1).getTime() - start.getTime()).toBe(hours * HOUR);
  mountAt(start);
  pass(hours * HOUR - 1);
  expect(day()).toBe(date);
  pass(1);
  expect([day(), jest.getTimerCount()]).toEqual([next, 1]);
  pass(24 * HOUR);
  expect(seen).toHaveLength(3);
});

test('the timer was suspended: a return to the foreground changes the day and sets the next midnight', () => {
  mountAt(new Date(2026, 10, 30, 22, 0));
  jest.setSystemTime(new Date(2026, 11, 1, 7, 0));
  appState('background');
  appState('inactive');
  expect(day()).toBe('2026-11-30');
  appState('active');
  expect([day(), jest.getTimerCount()]).toEqual(['2026-12-01', 1]);
  pass(17 * HOUR);
  expect(day()).toBe('2026-12-02');
});

test('a return on the same day changes nothing and leaves one timer', () => {
  mountAt(new Date(2026, 10, 30, 12, 0));
  appState('active');
  appState('active');
  expect([seen, jest.getTimerCount()]).toEqual([['2026-11-30'], 1]);
});

test('unmounting clears the timer and the listener', () => {
  mountAt(new Date(2026, 10, 30, 23, 50));
  expect([jest.getTimerCount(), mockListeners.size]).toEqual([1, 1]);
  act(() => tree.unmount());
  expect([jest.getTimerCount(), mockListeners.size]).toEqual([0, 0]);
  jest.setSystemTime(new Date(2026, 11, 1, 7, 0));
  appState('active');
  expect(seen).toEqual(['2026-11-30']);
});
