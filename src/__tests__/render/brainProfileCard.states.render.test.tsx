// PHASE4_ROWS.md row 31, BrainProfileCard (src/components/ai/BrainProfileCard.tsx) states: a
// failed read shows the shared error with Retry, never the still-learning state or an old
// profile; loading, still learning and the profile show no error. useBrainProfile is mocked.
import { BrainProfileCard } from '@/components/ai/BrainProfileCard';
import { Skeleton } from '@/components/display';
import { useBrainProfile } from '@/lib/data/aiBrain';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, buttonWithTitle, renderScreen } from './helpers';

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonList: () => null,
}));

jest.mock('@/lib/data/aiBrain', () => ({ useBrainProfile: jest.fn() }));

const copy = en.insights.brainProfile;
const PROFILE = {
  typical_daily_calories: 2100,
  typical_macros: null,
  goal_adherence_score: 80,
  eating_patterns: null,
  gym_patterns: { preferred_weekdays: ['monday'] },
  scan_accuracy_profile: null,
  last_rebuilt: null,
  not_enough_data: false,
};
const refetch = jest.fn();

function render(read: Partial<ReturnType<typeof useBrainProfile>>) {
  jest.mocked(useBrainProfile).mockReturnValue({
    profile: null,
    loading: false,
    notEnoughData: true,
    isError: false,
    refetch,
    ...read,
  });
  return renderScreen(<BrainProfileCard />);
}

beforeEach(() => refetch.mockClear());

test.each([
  ['with no profile', { profile: null, notEnoughData: true }],
  ['with an old profile', { profile: PROFILE, notEnoughData: false }],
])('a failed read %s: the error, and Retry reads again', (_label, read) => {
  const tree = render({ ...read, isError: true });
  const text = allText(tree);
  for (const line of [copy.title, en.errorState.title, en.errorState.message]) expect(text).toContain(line);
  for (const line of [copy.learningTitle, copy.typicalIntake]) expect(text).not.toContain(line);

  act(() => (buttonWithTitle(tree, en.errorState.retry)?.props.onPress as () => void)());
  expect(refetch).toHaveBeenCalledTimes(1);
});

test('a retry in flight shows the skeletons, not the error', () => {
  const tree = render({ loading: true, isError: true });
  expect(tree.root.findAllByType(Skeleton)).toHaveLength(3);
  expect(allText(tree)).not.toContain(en.errorState.title);
});

test('not enough data: still learning, no error', () => {
  const text = allText(render({}));
  expect(text).toContain(copy.learningTitle);
  expect(text).not.toContain(en.errorState.title);
});

test('a profile: its rows, no error', () => {
  const text = allText(render({ profile: PROFILE, notEnoughData: false }));
  const lines = [
    copy.title,
    copy.typicalIntakeValue.replace('{{value}}', '2100'),
    copy.goalAdherenceValue.replace('{{value}}', '80'),
    copy.weekdays.monday,
    copy.updated.replace('{{time}}', copy.recently),
  ];
  for (const line of lines) expect(text).toContain(line);
  expect(text).not.toContain(en.errorState.title);
});
