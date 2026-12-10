// Row 31 round 673: the glass back button went back on every tap, so two taps in one frame
// popped the screen and the one behind it. One tap per frame now counts. A back the screen
// cancels (a step flow that steps back inside itself) leaves it in place, so the next frame
// takes a tap again.
import { router } from 'expo-router';

import { GlassBackButton } from '@/components/navigation/GlassButtons';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
}));

type Tree = ReturnType<typeof renderScreen>;

const backButton = (tree: Tree) => findAll(tree, (p) => p.accessibilityLabel === en.common.goBack && typeof p.onPress === 'function')[0];

function tapTwiceInOneFrame(tree: Tree) {
  const onPress = backButton(tree).props.onPress as () => void;
  act(() => {
    onPress();
    onPress();
  });
}

const nextFrame = () => act(() => new Promise<void>((r) => requestAnimationFrame(() => r())));

beforeEach(() => jest.mocked(router.back).mockClear());

test('two taps in one frame go back once', () => {
  tapTwiceInOneFrame(renderScreen(<GlassBackButton />));
  expect(router.back).toHaveBeenCalledTimes(1);
});

test('a back the screen cancels takes the next tap on the following frame', async () => {
  const stepBack = jest.fn();
  const tree = renderScreen(<GlassBackButton onPress={stepBack} />);

  tapTwiceInOneFrame(tree);
  expect(stepBack).toHaveBeenCalledTimes(1);

  await nextFrame();
  tapTwiceInOneFrame(tree);
  expect(stepBack).toHaveBeenCalledTimes(2);
});
