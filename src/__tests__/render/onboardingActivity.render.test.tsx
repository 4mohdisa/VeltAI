// Onboarding "Activity" step — single-select cards that auto-advance on tap.
// These EXECUTE the screen; they are not source-text greps.
import ActivityScreen from '@/app/onboarding/activity';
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
// Every asset is the number 1 under jest-expo; naming each activity image tells them apart.
jest.mock('../../../assets/onboarding/activity_sitting.png', () => 'activity_sitting');
jest.mock('../../../assets/onboarding/activity_light.png', () => 'activity_light');
jest.mock('../../../assets/onboarding/activity_moderate.png', () => 'activity_moderate');
jest.mock('../../../assets/onboarding/activity_very_active.png', () => 'activity_very_active');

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
])('%s: the headline and every activity card read from the locale file', async (lng, locale) => {
  await act(async () => {
    await i18n.changeLanguage(lng);
  });
  const tree = renderScreen(<ActivityScreen />);
  const { activityTitle, activitySedentary, activityLight, activityModerate, activityVeryActive } = locale.onboarding;

  expect(allText(tree)).toContain(activityTitle);
  for (const label of [activitySedentary, activityLight, activityModerate, activityVeryActive]) {
    expect(findAll(tree, (p) => p.accessibilityLabel === label)[0]).toBeDefined();
  }
  if (lng !== 'en') expect(allText(tree)).not.toContain(en.onboarding.activityTitle);
});

test('the headline renders', () => {
  const tree = renderScreen(<ActivityScreen />);
  expect(allText(tree)).toContain('How active are you?');
});

test('picking an activity level navigates to the next onboarding route', () => {
  jest.useFakeTimers();
  try {
    const tree = renderScreen(<ActivityScreen />);
    const card = findAll(tree, (p) => p.accessibilityLabel === 'Mostly sitting (office work)')[0];

    act(() => {
      (card.props.onPress as () => void)();
    });
    act(() => {
      jest.advanceTimersByTime(300);
    });

    expect(router.push).toHaveBeenCalledWith('/onboarding/training-days');
  } finally {
    jest.useRealTimers();
  }
});

test('each activity card shows its own clay image (row 36)', () => {
  const tree = renderScreen(<ActivityScreen />);
  const { activitySedentary, activityLight, activityModerate, activityVeryActive } = en.onboarding;
  const shown = (label: string) =>
    findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onPress === 'function')[0]
      .findAll((n) => typeof n.props.source === 'string')
      .map((n) => n.props.source as string);
  expect([activitySedentary, activityLight, activityModerate, activityVeryActive].map((label) => [label, [...new Set(shown(label))]])).toEqual([
    [activitySedentary, ['activity_sitting']],
    [activityLight, ['activity_light']],
    [activityModerate, ['activity_moderate']],
    [activityVeryActive, ['activity_very_active']],
  ]);
});

// Soak round 6: like the goal step, the four image cards and the header need
// about 656 pt, more than a 4.7 inch phone has, and more again when a long
// label wraps or at larger text sizes. The cards scroll, so the last activity
// level can always be reached.
test('the activity cards sit in a scroll view, so the last one is reachable on a short screen', () => {
  const tree = renderScreen(<ActivityScreen />);
  const scrollers = tree.root.findAllByType(ScrollView);
  expect(scrollers).toHaveLength(1);
  for (const label of [en.onboarding.activitySedentary, en.onboarding.activityVeryActive]) {
    expect(scrollers[0].findAll((n) => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function').length).toBeGreaterThan(0);
  }
});
