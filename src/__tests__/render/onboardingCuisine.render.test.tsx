// Onboarding "Cuisine" step — multi-select tiles with a Continue button,
// disabled until at least one is picked. These EXECUTE the screen; they are
// not source-text greps.
import CuisineScreen from '@/app/onboarding/cuisine';
import { CUISINE_OPTIONS } from '@/components/onboarding/cuisines';
import i18n from '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import es from '@/lib/i18n/locales/es.json';
import fr from '@/lib/i18n/locales/fr.json';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { router } from 'expo-router';
import { act, allText, buttonWithTitle, findAll, renderScreen } from './helpers';

// Every asset is the number 1 under jest-expo; naming each cuisine image tells them apart.
jest.mock('../../../assets/onboarding/cuisine_south_asian.png', () => 'cuisine_south_asian');
jest.mock('../../../assets/onboarding/cuisine_east_asian.png', () => 'cuisine_east_asian');
jest.mock('../../../assets/onboarding/cuisine_southeast_asian.png', () => 'cuisine_southeast_asian');
jest.mock('../../../assets/onboarding/cuisine_middle_eastern.png', () => 'cuisine_middle_eastern');
jest.mock('../../../assets/onboarding/cuisine_mediterranean.png', () => 'cuisine_mediterranean');
jest.mock('../../../assets/onboarding/cuisine_western.png', () => 'cuisine_western');
jest.mock('../../../assets/onboarding/cuisine_african.png', () => 'cuisine_african');
jest.mock('../../../assets/onboarding/cuisine_latin_american.png', () => 'cuisine_latin_american');

beforeEach(() => {
  useOnboardingStore.getState().reset();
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
])('%s: the title, subtitle, every tile and Continue read from the locale file', async (lng, locale) => {
  await act(async () => {
    await i18n.changeLanguage(lng);
  });
  const c = locale.onboarding.cuisine;
  const tree = renderScreen(<CuisineScreen />);
  const text = allText(tree);

  expect(text).toContain(c.title);
  expect(text).toContain(c.subtitle);
  for (const label of Object.values(c.options)) {
    expect(findAll(tree, (p) => p.accessibilityLabel === label)[0]).toBeDefined();
  }
  expect(buttonWithTitle(tree, locale.onboarding.measurements.continue)).toBeDefined();
  if (lng !== 'en') {
    const english = en.onboarding.cuisine;
    expect(text).not.toContain(english.title);
    expect(text).not.toContain(english.subtitle);
    for (const label of Object.values(english.options)) {
      expect(findAll(tree, (p) => p.accessibilityLabel === label)).toHaveLength(0);
    }
  }
});

test('the headline renders', () => {
  const tree = renderScreen(<CuisineScreen />);
  expect(allText(tree)).toContain('What do you usually eat?');
});

test('picking a cuisine then pressing Continue navigates to the next onboarding route', () => {
  const tree = renderScreen(<CuisineScreen />);
  const tile = findAll(tree, (p) => p.accessibilityLabel === 'South Asian')[0];
  act(() => (tile.props.onPress as () => void)());

  const cont = buttonWithTitle(tree, 'Continue');
  act(() => (cont!.props.onPress as () => void)());

  expect(router.push).toHaveBeenCalledWith('/onboarding/dietary');
});

test('each cuisine tile shows its own clay image and no emoji (row 36)', () => {
  const tree = renderScreen(<CuisineScreen />);
  const options = en.onboarding.cuisine.options;
  const shown = (label: string) => [
    ...new Set(
      findAll(tree, (p) => p.accessibilityLabel === label)[0]
        .findAll((n) => typeof n.props.source === 'string')
        .map((n) => n.props.source as string),
    ),
  ];
  expect(Object.values(options).map((label) => [label, shown(label)])).toEqual(
    Object.entries(options).map(([value, label]) => [label, [`cuisine_${value}`]]),
  );
  expect(allText(tree)).not.toMatch(/\p{Extended_Pictographic}|\p{Regional_Indicator}/u);
});

test('the tile images come from CUISINE_OPTIONS and stay decorative (row 36)', () => {
  const tree = renderScreen(<CuisineScreen />);
  const images = findAll(tree, (p) => typeof p.source === 'string' && p.accessible === false);
  expect([...new Set(images.map((n) => n.props.source))]).toEqual(CUISINE_OPTIONS.map((o) => o.image));
  expect(images.every((n) => n.props.accessibilityLabel === undefined)).toBe(true);
});

// Round 481: two tiles tapped before the screen drew again both read the same list, so the
// second tap dropped the first pick, and a second tap on one tile left it picked.
test('two taps before the next draw both count', () => {
  const tree = renderScreen(<CuisineScreen />);
  const press = (label: string) => findAll(tree, (p) => p.accessibilityLabel === label)[0].props.onPress as () => void;
  const [southAsian, western] = [press('South Asian'), press(en.onboarding.cuisine.options.western)];

  act(() => {
    southAsian();
    western();
  });
  expect(useOnboardingStore.getState().cuisines).toEqual(['south_asian', 'western']);

  const sameTile = press(en.onboarding.cuisine.options.western);
  act(() => {
    sameTile();
    sameTile();
  });
  expect(useOnboardingStore.getState().cuisines).toEqual(['south_asian', 'western']);
});
