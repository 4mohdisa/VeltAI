// Row 31, round 1600: My schedule's three rows (today, tomorrow, the day after) follow the
// device's calendar day in Australia/Adelaide, pinned at the fixed instants in localDateCases:
// midday, 23:59 and 00:01, both DST change days and a leap day. At 00:01 local the UTC date is
// still yesterday, so a card that read the UTC day would show yesterday's plan as today's.
import { MyScheduleCard } from '@/components/gym/MyScheduleCard';
import type { WeeklySchedule } from '@/lib/api';
import { useSchedule } from '@/lib/data/gymSchedule';
import { LOCAL_DAY_CASES, runZone, setClock } from '../helpers/localDateCases';
import { findAll, renderScreen } from './helpers';

jest.mock('@/lib/data/gymSchedule', () => ({ useSchedule: jest.fn() }));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useFocusEffect: jest.fn(),
}));

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Every day planned, each with a workout named for its weekday. */
const SCHEDULE: WeeklySchedule = WEEKDAYS.map((day, dow) => ({
  day_of_week: dow,
  day_name: day,
  is_rest_day: false,
  template_id: `t${dow}`,
  template: { id: `t${dow}`, user_id: 'u', name: `${day} plan`, estimated_duration_minutes: null, created_at: '', updated_at: '', exercises: [] },
}));

/** The local weekday (0 is Sunday) of each local day in LOCAL_DAY_CASES. */
const WEEKDAY_OF: Record<string, number> = { '2026-06-15': 1, '2026-06-16': 2, '2026-10-04': 0, '2026-04-05': 0, '2028-02-29': 2 };

/** The card's spoken rows with the clock at `at`. */
function rowsAt(at: string): string {
  setClock(at);
  jest.mocked(useSchedule).mockReturnValue({ schedule: SCHEDULE, loading: false, isError: false, refetch: jest.fn(), revalidate: jest.fn() });
  const card = findAll(renderScreen(<MyScheduleCard />), (p) => typeof p.accessibilityLabel === 'string' && p.accessibilityLabel.startsWith('My schedule'))[0];
  return card.props.accessibilityLabel as string;
}

afterEach(() => jest.useRealTimers());

test('runs in Australia/Adelaide', () => {
  expect(runZone()).toBe('Australia/Adelaide');
});

test.each(LOCAL_DAY_CASES)('$name ($at): today, tomorrow and the day after are local days', ({ at, day }) => {
  const [today, tomorrow, after] = [0, 1, 2].map((k) => WEEKDAYS[(WEEKDAY_OF[day] + k) % 7]);
  expect(rowsAt(at)).toBe(`My schedule, 7 days planned, Today, ${today} plan, Tomorrow, ${tomorrow} plan, ${after}, ${after} plan`);
});
