// Onboarding "Body type" step — single-select cards that auto-advance on tap.
// These EXECUTE the screen; they are not source-text greps.
import BodyTypeScreen from '@/app/onboarding/body-type';
import i18n from '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import es from '@/lib/i18n/locales/es.json';
import fr from '@/lib/i18n/locales/fr.json';
import { useReduceMotion } from '@/lib/design/reduceMotion';
import { layout } from '@/lib/design/tokens';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { act, allText, findAll, renderScreen, screenTitle } from './helpers';

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => false) }));

beforeEach(() => {
  useOnboardingStore.getState().reset();
  (useReduceMotion as jest.Mock).mockReturnValue(false);
});

afterEach(async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
});

const optionKeys = ['skinny', 'skinnyFat', 'average', 'overweight', 'muscular'] as const;

test.each([
  ['en', en],
  ['es', es],
  ['fr', fr],
])('%s: the title, subtitle and every option read from the locale file', async (lng, locale) => {
  await act(async () => {
    await i18n.changeLanguage(lng);
  });
  const b = locale.onboarding.bodyType;
  const tree = renderScreen(<BodyTypeScreen />);
  const text = allText(tree);

  expect(text).toContain(b.title);
  expect(text).toContain(b.subtitle);
  for (const key of optionKeys) {
    expect(findAll(tree, (p) => p.accessibilityLabel === b[key])[0]).toBeDefined();
    expect(text).toContain(b[`${key}Desc`]);
  }
  if (lng !== 'en') {
    const english = en.onboarding.bodyType;
    expect(text).not.toContain(english.title);
    for (const key of optionKeys) {
      expect(findAll(tree, (p) => p.accessibilityLabel === english[key])).toHaveLength(0);
      expect(text).not.toContain(english[`${key}Desc`]);
    }
  }
});

test('the headline renders', () => {
  const tree = renderScreen(<BodyTypeScreen />);
  expect(screenTitle(tree)).toBe('What does your body look like right now?');
});

test('every card gives screen readers its description as the hint', () => {
  const b = en.onboarding.bodyType;
  const tree = renderScreen(<BodyTypeScreen />);
  for (const key of optionKeys) {
    const card = findAll(tree, (p) => p.accessibilityLabel === b[key] && typeof p.onPress === 'function')[0];
    expect(card.props.accessibilityHint).toBe(b[`${key}Desc`]);
  }
});

test('with Reduce Motion, picking saves the choice and continues at once', () => {
  (useReduceMotion as jest.Mock).mockReturnValue(true);
  const tree = renderScreen(<BodyTypeScreen />);
  const card = findAll(tree, (p) => p.accessibilityLabel === en.onboarding.bodyType.average)[0];
  act(() => (card.props.onPress as () => void)());

  expect(useOnboardingStore.getState().body_type).toBe('average');
  expect(router.push).toHaveBeenCalledWith('/onboarding/targets');
});

test('Back returns to the previous step', () => {
  const tree = renderScreen(<BodyTypeScreen />);
  const back = findAll(tree, (p) => p.accessibilityLabel === en.common.goBack && typeof p.onPress === 'function')[0];
  act(() => (back.props.onPress as () => void)());

  expect(router.back).toHaveBeenCalled();
  expect(router.push).not.toHaveBeenCalled();
});

test('picking a body type navigates to the next onboarding route', () => {
  jest.useFakeTimers();
  try {
    const tree = renderScreen(<BodyTypeScreen />);
    const card = findAll(tree, (p) => p.accessibilityLabel === 'Skinny')[0];

    act(() => {
      (card.props.onPress as () => void)();
    });
    act(() => {
      jest.advanceTimersByTime(300);
    });

    expect(router.push).toHaveBeenCalledWith('/onboarding/targets');
  } finally {
    jest.useRealTimers();
  }
});

// Row 38: each card draws the BodyFigure for its own body type, in place of an emoji.
describe('Row 38: body figures on the cards', () => {
  const b = en.onboarding.bodyType;
  const cardFor = (tree: ReturnType<typeof renderScreen>, key: (typeof optionKeys)[number]) =>
    findAll(tree, (p) => p.accessibilityLabel === b[key] && typeof p.onPress === 'function')[0];
  const figuresIn = (card: ReturnType<typeof cardFor>) => card.findAll((n) => n.props.testID === 'body-figure');

  test('every card holds the figure for its own body type, and the screen has no emoji', () => {
    const tree = renderScreen(<BodyTypeScreen />);
    for (const key of optionKeys) {
      const labels = new Set(figuresIn(cardFor(tree, key)).map((n) => n.props.accessibilityLabel));
      expect(labels).toEqual(new Set([`${b[key]} body figure`]));
    }
    expect(allText(tree)).not.toMatch(/\p{Extended_Pictographic}/u);
  });

  test('tapping a card still selects it', () => {
    (useReduceMotion as jest.Mock).mockReturnValue(true);
    const tree = renderScreen(<BodyTypeScreen />);
    expect(cardFor(tree, 'muscular').props.accessibilityState).toEqual({ selected: false });

    act(() => (cardFor(tree, 'muscular').props.onPress as () => void)());

    expect(useOnboardingStore.getState().body_type).toBe('muscular');
    expect(cardFor(tree, 'muscular').props.accessibilityState).toEqual({ selected: true });
    expect(cardFor(tree, 'skinny').props.accessibilityState).toEqual({ selected: false });
  });
});

// Soak round 8: the header, a two-line title, the subtitle and five cards need
// about 673 pt or more, over what a 4.7 inch phone has. The cards scroll, so the
// last body type can always be reached. This step has no footer.
test('the body type cards sit in a scroll view, so the last one is reachable on a short screen', () => {
  const b = en.onboarding.bodyType;
  const tree = renderScreen(<BodyTypeScreen />);
  const scrollers = tree.root.findAllByType(ScrollView);
  expect(scrollers).toHaveLength(1);
  for (const label of [b.skinny, b.muscular]) {
    expect(scrollers[0].findAll((n) => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function').length).toBeGreaterThan(0);
  }
});

// Soak round 8: every card is at least 44 pt tall, and the 36 pt back circle
// reaches 44 pt with its hit slop.
test('every card and the back action have a touch target of at least 44 pt', () => {
  const b = en.onboarding.bodyType;
  const tree = renderScreen(<BodyTypeScreen />);
  const pressable = (label: string) => findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onPress === 'function')[0];
  const flat = (style: unknown) => StyleSheet.flatten(style as StyleProp<ViewStyle>) ?? {};

  for (const key of optionKeys) {
    expect(flat(pressable(b[key]).props.style).minHeight).toBeGreaterThanOrEqual(layout.tapTarget);
  }
  const back = pressable(en.common.goBack);
  const { width, height } = flat(back.props.style);
  const slop = back.props.hitSlop as number;
  expect((width as number) + slop * 2).toBeGreaterThanOrEqual(layout.tapTarget);
  expect((height as number) + slop * 2).toBeGreaterThanOrEqual(layout.tapTarget);
});
