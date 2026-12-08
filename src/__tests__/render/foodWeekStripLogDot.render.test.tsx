// The week strip's dots follow what is logged on this device: the first meal of a day puts
// its dot on, and deleting a day's last row takes it off, without waiting for the next read
// of /api/food/days (the Food tab stays mounted, so that read does not come again on its own).
import { WeekStrip } from '@/components/food/WeekStrip';
import { useLoggedDays } from '@/lib/data/foodDays';
import { useFoodStore } from '@/lib/data/foodStore';
import { fromIso, isoDate } from '@/lib/date/localDate';
import { formatWeekdayDate } from '@/lib/formatting';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

const TODAY = isoDate(new Date());
const YESTERDAY = (() => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return isoDate(d);
})();
const MEAL = {
  slot: 'Lunch' as const,
  items: [{ id: 'local-1', name: 'Toast', quantityG: 50, calories: 150, protein: 5, carbs: 25, fat: 2 }],
};

let serverDays: string[];

beforeEach(() => {
  useFoodStore.setState({ byDate: {} });
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ data: serverDays, error: null }),
  }));
});

function Strip() {
  const { data } = useLoggedDays();
  return <WeekStrip selected={TODAY} today={TODAY} onSelect={() => undefined} loggedDays={data} />;
}

const flush = () =>
  act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });

const hasDot = (tree: ReturnType<typeof renderScreen>, iso: string) =>
  findAll(tree, (p) => typeof p.accessibilityLabel === 'string' && p.accessibilityLabel.startsWith(en.calendar.dayLogged.replace('{{date}}', formatWeekdayDate(fromIso(iso))))).length > 0;

test("the first meal logged on a day puts that day's dot on", async () => {
  serverDays = [];
  const tree = renderScreen(<Strip />);
  await flush();
  expect(hasDot(tree, TODAY)).toBe(false);

  act(() => useFoodStore.getState().setDayMeals(TODAY, [MEAL as never]));
  // Was false: the hollow "nothing logged" ring stayed under a day with a meal on screen.
  expect(hasDot(tree, TODAY)).toBe(true);
});

test("deleting a day's last row takes its dot off", async () => {
  serverDays = [YESTERDAY];
  const tree = renderScreen(<Strip />);
  await flush();
  expect(hasDot(tree, YESTERDAY)).toBe(true);

  act(() => useFoodStore.getState().setDayMeals(YESTERDAY, []));
  expect(hasDot(tree, YESTERDAY)).toBe(false);
});
