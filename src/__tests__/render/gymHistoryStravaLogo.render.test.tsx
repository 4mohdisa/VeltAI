// PHASE4_ROWS.md row 41: a session imported from Strava carries Strava's official
// Powered by Strava logo, drawn from its file at the artwork's own proportions, and a
// session that is not from Strava carries no Strava mark at all.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GymHistoryScreen from '@/app/gym/history';
import { useGymStore } from '@/lib/data/gymStore';
import { act, allText, findAll, renderScreen } from './helpers';

// Every asset is the number 1 under jest-expo; naming the logo files tells them apart.
jest.mock('../../../assets/brand/strava/api_logo_pwrdBy_strava_horiz_orange.svg', () => 'api_logo_pwrdBy_strava_horiz_orange');
jest.mock('../../../assets/brand/strava/api_logo_cptblWith_strava_stack_orange.svg', () => 'api_logo_cptblWith_strava_stack_orange');

const mockListSessions = jest.fn();
jest.mock('@/lib/api', () => ({
  api: {
    gym: {
      listSessions: (...args: unknown[]) => mockListSessions(...args),
      streak: async () => ({ current_streak: 0, longest_streak: 0, last_gym_date: null, freeze_used: false, last_freeze_date: null, total_days: 0 }),
    },
  },
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({ SkeletonList: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
/** The official artwork is 365 by 37. */
const LOGO_ASPECT = 365 / 37;

const render = async (strava: boolean) => {
  useGymStore.getState().reset();
  mockListSessions.mockResolvedValue([
    { id: 's1', user_id: 'u1', date: '2026-11-20', name: 'Run', notes: null, duration_minutes: 30, created_at: '2026-11-20T09:00:00Z', strava },
  ]);
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GymHistoryScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  return tree;
};
type Tree = Awaited<ReturnType<typeof render>>;
const stravaMarks = (tree: Tree) => findAll(tree, (p) => typeof p.source === 'string' && p.source.includes('strava'));
/** Whether any drawn text holds the words: allText is the rendered tree as JSON, where text is a children array. */
const showsText = (tree: Tree, words: string) => new RegExp(`"children":\\["[^"\\]]*${words}`).test(allText(tree));

test('a session from Strava shows the official Powered by Strava logo, unstretched, and no other Strava mark or text', async () => {
  const tree = await render(true);

  const marks = stravaMarks(tree);
  expect(marks.length).toBeGreaterThan(0);
  for (const mark of marks) {
    expect(mark.props.source).toBe('api_logo_pwrdBy_strava_horiz_orange');
    expect(mark.props.accessibilityLabel).toBe('Powered by Strava');
    expect(mark.props.contentFit).toBe('contain');
    expect(mark.props.style.width / mark.props.style.height).toBeCloseTo(LOGO_ASPECT, 5);
  }
  expect(showsText(tree, '30 min')).toBe(true);
  expect(showsText(tree, 'Strava')).toBe(false);
});

test('a session that is not from Strava shows no Strava logo', async () => {
  const tree = await render(false);

  expect(showsText(tree, '30 min')).toBe(true);
  expect(stravaMarks(tree).length).toBe(0);
  expect(findAll(tree, (p) => p.accessibilityLabel === 'Powered by Strava').length).toBe(0);
});
