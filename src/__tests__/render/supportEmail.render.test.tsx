// Row 31: the Support screen (src/app/profile/support.tsx) shows and mails the one support
// address in src/lib/config/support.ts.
import { Linking } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import SupportScreen from '@/app/profile/support';
import { SUPPORT_EMAIL } from '@/lib/config/support';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, findAll, renderScreen } from './helpers';

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

afterEach(() => jest.restoreAllMocks());

test('the Email support row shows SUPPORT_EMAIL and mails it', async () => {
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <SupportScreen />
    </SafeAreaProvider>,
  );
  expect(allText(tree)).toContain(SUPPORT_EMAIL);

  openURL.mockClear();
  const row = findAll(
    tree,
    (p) => String(p.accessibilityLabel ?? '').includes(en.support.emailSupport) && typeof p.onPress === 'function',
  )[0];
  await act(async () => (row.props.onPress as () => void)());
  expect(openURL).toHaveBeenCalledTimes(1);
  expect(openURL).toHaveBeenCalledWith(`mailto:${SUPPORT_EMAIL}`);
});
