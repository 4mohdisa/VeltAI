// Row 31: the Food tab's week strip (src/components/food/WeekStrip.tsx) names the month of the
// week it shows. A week from Mon 30 Nov to Sun 6 Dec used to read only the selected day's month.
import { WeekStrip } from '@/components/food/WeekStrip';
import { isoDate } from '@/lib/date/localDate';
import { formatMonthYear } from '@/lib/formatting';
import { findAll, renderScreen } from './helpers';

/** The month label the strip shows, with the clock at `now`. */
function monthLabel(now: Date): string[] {
  jest.useFakeTimers({ now });
  const today = isoDate(new Date());
  const tree = renderScreen(
    <WeekStrip selected={today} today={today} onSelect={() => {}} loggedDays={new Set()} />,
  );
  return findAll(tree, (p) => p.variant === 'label' && typeof p.children === 'string').map((n) => n.props.children as string);
}

afterEach(() => jest.useRealTimers());

test('a week across two months names both, first to last', () => {
  const months = `${formatMonthYear(new Date(2026, 10, 1))} – ${formatMonthYear(new Date(2026, 11, 1))}`;
  // Was only December 2026: the selected day's month.
  expect(monthLabel(new Date(2026, 11, 1, 9, 0))).toEqual([months]);
});

test('a week inside one month names it once', () => {
  expect(monthLabel(new Date(2026, 11, 9, 9, 0))).toEqual([formatMonthYear(new Date(2026, 11, 1))]);
});
