// PHASE3_ROWS.md row 13, WeekStrip (src/components/food/WeekStrip.tsx) strings.
// The seven day letters come from calendar.weekdayLetters, the month control
// from food.pickDayLabel and a logged day from calendar.dayLogged, all read from
// the locale files in English and then in Spanish.
import { WeekStrip } from '@/components/food/WeekStrip';
import { fromIso } from '@/lib/date/localDate';
import { formatMonthYear, formatWeekdayDate } from '@/lib/formatting';
import i18n from '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import es from '@/lib/i18n/locales/es.json';
import { act, findAll, renderScreen } from './helpers';

// A fixed day, so the month check does not depend on the run date.
const today = '2026-12-09';

function renderStrip() {
  return renderScreen(
    <WeekStrip selected={today} today={today} onSelect={() => {}} loggedDays={new Set([today])} onOpenCalendar={() => {}} />,
  );
}

type Tree = ReturnType<typeof renderStrip>;
const letters = (tree: Tree) =>
  tree.root
    .findAll((n) => typeof n.type === 'string' && typeof n.props.children === 'string' && n.props.children.length === 1)
    .map((n) => n.props.children as string);
const hasLabel = (tree: Tree, label: string) => findAll(tree, (p) => p.accessibilityLabel === label).length > 0;
const dayLogged = (template: string) => template.replace('{{date}}', formatWeekdayDate(fromIso(today)));

afterEach(async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
});

test('English: day letters and labels come from en.json', () => {
  const tree = renderStrip();
  expect(letters(tree).join('')).toBe(en.calendar.weekdayLetters);
  expect(hasLabel(tree, en.food.pickDayLabel.replace('{{date}}', formatMonthYear(fromIso(today))))).toBe(true);
  expect(findAll(tree, (p) => typeof p.accessibilityLabel === 'string' && (p.accessibilityLabel as string).startsWith(dayLogged(en.calendar.dayLogged))).length).toBeGreaterThan(0);
});

test('Spanish: day letters switch to es.json', async () => {
  await act(async () => {
    await i18n.changeLanguage('es');
  });
  const tree = renderStrip();
  expect(letters(tree).join('')).toBe(es.calendar.weekdayLetters);
  expect(hasLabel(tree, es.food.pickDayLabel.replace('{{date}}', formatMonthYear(fromIso(today))))).toBe(true);
});

// Row 31, round 1604: Next week moves the selected day on by 7, but is enabled while the shown
// week ends before today. From a day late in that week, 7 on lands after today, which the strip
// and the calendar never let a user pick, and the Food tab would log into it. It stops at today.
test.each([
  ["a Thursday when today is the next Wednesday", "2026-12-09", "2026-12-03", "2026-12-09"],
  ["across the new year", "2027-01-01", "2026-12-26", "2027-01-01"],
  ["across the leap day", "2028-02-29", "2028-02-25", "2028-02-29"],
  ["two weeks back, landing before today", "2026-12-09", "2026-11-26", "2026-12-03"],
  ["across the DST start, landing on the day before", "2026-10-04", "2026-09-26", "2026-10-03"],
])("Next week from %s selects no day after today", (_case, day, selected, expected) => {
  const onSelect = jest.fn();
  const tree = renderScreen(<WeekStrip selected={selected} today={day} onSelect={onSelect} loggedDays={new Set()} />);
  act(() => (findAll(tree, (p) => p.accessibilityLabel === en.weekStrip.nextWeek)[0].props.onPress as () => void)());
  expect(onSelect).toHaveBeenCalledWith(expected);
});
