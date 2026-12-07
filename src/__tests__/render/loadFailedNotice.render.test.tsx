// LoadFailedNotice (src/components/display/LoadFailedNotice.tsx): the Retry link
// is one line of footnote text, so its touch area is widened to the 44 pt minimum
// with hitSlop. hitSlop adds no layout, so the notice looks the same everywhere.
import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { layout, type } from '@/lib/design/tokens';
import i18n from '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import es from '@/lib/i18n/locales/es.json';
import fr from '@/lib/i18n/locales/fr.json';
import { act, findAll, renderScreen } from './helpers';

afterAll(async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
});

describe.each([
  ['en', en],
  ['es', es],
  ['fr', fr],
])('%s', (lang, locale) => {
  beforeEach(async () => {
    await act(async () => {
      await i18n.changeLanguage(lang);
    });
  });

  const retryIn = (tree: ReturnType<typeof renderScreen>) =>
    findAll(tree, (p) => p.accessibilityLabel === locale.common.tryAgain && typeof p.onPress === 'function')[0];

  test('Retry is at least 44 pt tall to touch, with no change to its layout', () => {
    const onRetry = jest.fn();
    const retry = retryIn(renderScreen(<LoadFailedNotice message="Could not load." onRetry={onRetry} />));
    const slop = retry.props.hitSlop as { top: number; bottom: number };

    expect(type.footnote.lineHeight + slop.top + slop.bottom).toBeGreaterThanOrEqual(layout.tapTarget);
    expect(retry.props.minTapTarget).toBe(false);
    act(() => (retry.props.onPress as () => void)());
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  test('with no onRetry there is no Retry link', () => {
    expect(retryIn(renderScreen(<LoadFailedNotice message="Could not load." />))).toBeUndefined();
  });
});
