// PHASE4_ROWS.md row 31: the Support screen (src/app/profile/support.tsx) opens one compose
// sheet per tap. A second tap on "Email support" or "Send feedback" before the mail app
// answers is ignored, and once it has answered the next tap opens mail again.
import { Linking } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import SupportScreen from '@/app/profile/support';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

type Tree = ReturnType<typeof renderScreen>;

const renderSupport = () =>
  renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <SupportScreen />
    </SafeAreaProvider>,
  );

const emailRow = (tree: Tree) =>
  findAll(tree, (p) => String(p.accessibilityLabel ?? '').includes(en.support.emailSupport) && typeof p.onPress === 'function')[0]
    .props.onPress as () => void;

/** Holds the mail app's answer until the test gives it, so both taps land while it is open. */
function holdMail() {
  let answer: () => void = () => undefined;
  const openURL = jest
    .spyOn(Linking, 'openURL')
    .mockClear()
    .mockResolvedValue(true)
    .mockReturnValueOnce(new Promise((resolve) => (answer = () => resolve(true))));
  return { openURL, answer: () => act(async () => answer()) };
}

afterEach(() => jest.restoreAllMocks());

test('"Email support" opens mail once for two taps in the same frame', async () => {
  const tree = renderSupport();
  const mail = holdMail();
  const press = emailRow(tree);
  act(() => {
    press();
    press();
  });
  expect(mail.openURL).toHaveBeenCalledTimes(1);

  await mail.answer();
  act(() => emailRow(tree)());
  expect(mail.openURL).toHaveBeenCalledTimes(2);
});

test('"Send feedback" opens mail once for two taps in the same frame', async () => {
  const tree = renderSupport();
  const field = findAll(tree, (p) => p.label === en.support.sendFeedback && typeof p.onChangeText === 'function')[0];
  act(() => (field.props.onChangeText as (text: string) => void)('Love the app'));
  const mail = holdMail();
  const press = buttonWithTitle(tree, en.support.sendFeedback)!.props.onPress as () => void;
  act(() => {
    press();
    press();
  });
  expect(mail.openURL).toHaveBeenCalledTimes(1);

  await mail.answer();
});

test('"Send feedback" keeps the typed text once Mail opens, so a cancelled email loses nothing', async () => {
  const tree = renderSupport();
  const field = () => findAll(tree, (p) => p.label === en.support.sendFeedback && typeof p.onChangeText === 'function')[0];
  act(() => (field().props.onChangeText as (text: string) => void)('Love the app'));
  const mail = holdMail();
  act(() => (buttonWithTitle(tree, en.support.sendFeedback)!.props.onPress as () => void)());

  await mail.answer();
  expect(field().props.value).toBe('Love the app');
});
