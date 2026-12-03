// PHASE4_ROWS.md row 31, hunt round 1040: a day's workout chosen on My schedule
// (src/app/gym/schedule.tsx) shows over the read schedule until the next read, and that
// choice belongs to the account that made it. When another account signs in directly, its
// week shows none of the last account's choices. Same api mocks as schedule.render.test.tsx,
// answering as whichever account the real queue says is signed in.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import ScheduleScreen from '@/app/gym/schedule';
import { useToastStore } from '@/components/display/toastStore';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, allText, findAll, renderScreen } from './helpers';

const mockIsA = () => jest.requireActual('@/lib/offline/queue').queueAccount() === 'user-a';
const mockWorkoutOfA = {
  id: 'ta',
  user_id: 'user-a',
  name: 'Legs A',
  estimated_duration_minutes: 45,
  created_at: '2026-11-01T00:00:00Z',
  updated_at: '2026-11-01T00:00:00Z',
  exercises: [],
};
const mockSetScheduleDay = jest.fn(() => Promise.resolve({}));
const mockRestingWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(
  (day_name, day_of_week) => ({ day_of_week, day_name, is_rest_day: true, template_id: null, template: null }),
);
jest.mock('@/lib/api', () => ({
  api: {
    gym: {
      getSchedule: () => Promise.resolve(mockRestingWeek),
      getTemplates: () => Promise.resolve(mockIsA() ? [mockWorkoutOfA] : []),
      setScheduleDay: () => mockSetScheduleDay(),
    },
  },
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });
const press = (tree: ReturnType<typeof renderScreen>, label: string) =>
  act(async () => {
    (findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onPress === 'function')[0].props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });

/** A's week, with "Legs A" just chosen for Tuesday. */
async function chosenByA() {
  await setQueueAccount('user-a');
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ScheduleScreen />
    </SafeAreaProvider>,
  );
  await settle();
  await press(tree, 'Tuesday, rest day');
  await press(tree, 'Legs A');
  return tree;
}

test("A's choice for a day goes when B signs in", async () => {
  const tree = await chosenByA();
  expect(allText(tree)).toContain('Legs A');

  await act(() => setQueueAccount('user-b'));
  await settle();
  expect(allText(tree)).not.toContain('Legs A');
});

test("A's save failing after B signs in shows B no error", async () => {
  let fail: (e: Error) => void = () => undefined;
  mockSetScheduleDay.mockReturnValueOnce(new Promise((_, reject) => (fail = reject)));
  useToastStore.getState().dismiss();
  await chosenByA();

  await act(() => setQueueAccount('user-b'));
  await act(async () => fail(new Error('Network request failed')));
  await settle();
  expect(useToastStore.getState().current?.message).not.toBe(en.gymSchedule.saveFailed);
});
