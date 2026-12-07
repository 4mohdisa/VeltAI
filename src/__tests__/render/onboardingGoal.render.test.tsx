// Onboarding "Goal" step — single-select cards that auto-advance on tap.
// These EXECUTE the screen; they are not source-text greps.
import GoalScreen from '@/app/onboarding/goal';
import i18n from '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import es from '@/lib/i18n/locales/es.json';
import fr from '@/lib/i18n/locales/fr.json';
import { useReduceMotion } from '@/lib/design/reduceMotion';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { router } from 'expo-router';
import { ScrollView } from 'react-native';
import { act, allText, findAll, renderScreen } from './helpers';

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => false) }));
// Every asset is the number 1 under jest-expo; naming each goal image tells them apart.
jest.mock('../../../assets/onboarding/goal_lose_weight.png', () => 'goal_lose_weight');
jest.mock('../../../assets/onboarding/goal_build_muscle.png', () => 'goal_build_muscle');
jest.mock('../../../assets/onboarding/goal_eat_healthier.png', () => 'goal_eat_healthier');
jest.mock('../../../assets/onboarding/goal_track_nutrition.png', () => 'goal_track_nutrition');

beforeEach(() => {
  useOnboardingStore.getState().reset();
  (useReduceMotion as jest.Mock).mockReturnValue(false);
});

afterEach(async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
});

test.each([
  ['en', en],
  ['es', es],
  ['fr', fr],
])('%s: the headline and every goal card read from the locale file', async (lng, locale) => {
  await act(async () => {
    await i18n.changeLanguage(lng);
  });
  const tree = renderScreen(<GoalScreen />);
  const { goalTitle, goalLose, goalMuscle, goalEatHealthier, goalTrack } = locale.onboarding;

  expect(allText(tree)).toContain(goalTitle);
  for (const label of [goalLose, goalMuscle, goalEatHealthier, goalTrack]) {
    expect(findAll(tree, (p) => p.accessibilityLabel === label)[0]).toBeDefined();
  }
  if (lng !== 'en') expect(allText(tree)).not.toContain(en.onboarding.goalTitle);
});

test('each goal card shows its own clay image (row 36)', () => {
  const tree = renderScreen(<GoalScreen />);
  const { goalLose, goalMuscle, goalEatHealthier, goalTrack } = en.onboarding;
  const shown = (label: string) =>
    findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onPress === 'function')[0]
      .findAll((n) => typeof n.props.source === 'string')
      .map((n) => n.props.source as string);
  expect([goalLose, goalMuscle, goalEatHealthier, goalTrack].map((label) => [label, [...new Set(shown(label))]])).toEqual([
    [goalLose, ['goal_lose_weight']],
    [goalMuscle, ['goal_build_muscle']],
    [goalEatHealthier, ['goal_eat_healthier']],
    [goalTrack, ['goal_track_nutrition']],
  ]);
});

test('the headline renders', () => {
  const tree = renderScreen(<GoalScreen />);
  expect(allText(tree)).toContain("What's your main goal?");
});

test('picking a goal navigates to the next onboarding route', () => {
  jest.useFakeTimers();
  try {
    const tree = renderScreen(<GoalScreen />);
    const card = findAll(tree, (p) => p.accessibilityLabel === 'Lose weight')[0];

    act(() => {
      (card.props.onPress as () => void)();
    });
    act(() => {
      jest.advanceTimersByTime(300);
    });

    expect(router.push).toHaveBeenCalledWith('/onboarding/activity');
  } finally {
    jest.useRealTimers();
  }
});

// Soak round 5: with the clay images the four cards and the header need about
// 656 pt, more than a 4.7 inch phone has, and more again at larger text sizes.
// The cards scroll, so the last goal can always be reached.
test('the goal cards sit in a scroll view, so the last one is reachable on a short screen', () => {
  const tree = renderScreen(<GoalScreen />);
  const scrollers = tree.root.findAllByType(ScrollView);
  expect(scrollers).toHaveLength(1);
  for (const label of [en.onboarding.goalLose, en.onboarding.goalTrack]) {
    expect(scrollers[0].findAll((n) => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function').length).toBeGreaterThan(0);
  }
});
