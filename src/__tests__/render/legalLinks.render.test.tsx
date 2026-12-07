// PHASE4_ROWS.md row 35: legal pages open the website in the in-app browser.
// The old routes /legal/privacy and /legal/terms open the same URL and step back;
// a page that cannot open shows a notice with the URL; and every legal link in
// the app goes through the one helper in src/lib/legal.ts.
import { readdirSync, readFileSync, statSync } from 'fs';
import { join, relative } from 'path';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

import PrivacyPolicyScreen from '@/app/legal/privacy';
import TermsScreen from '@/app/legal/terms';
import { useToastStore } from '@/components/display/toastStore';
import en from '@/lib/i18n/locales/en.json';
import { LEGAL_URLS, useOpenLegalPage } from '@/lib/legal';
import { act, renderScreen } from './helpers';

const openBrowser = jest.spyOn(WebBrowser, 'openBrowserAsync');

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

beforeEach(() => {
  openBrowser.mockReset().mockResolvedValue({ type: WebBrowser.WebBrowserResultType.DISMISS });
  useToastStore.getState().dismiss();
});

test.each([
  ['/legal/privacy', PrivacyPolicyScreen, LEGAL_URLS.privacy],
  ['/legal/terms', TermsScreen, LEGAL_URLS.terms],
])('%s opens its website page in the in-app browser, then steps back', async (_, Screen, url) => {
  renderScreen(<Screen />);
  await settle();
  expect(openBrowser).toHaveBeenCalledTimes(1);
  expect(openBrowser).toHaveBeenCalledWith(url);
  expect(router.back).toHaveBeenCalledTimes(1);
});

test('a second tap while a page is open does not open another sheet', async () => {
  let open: ReturnType<typeof useOpenLegalPage> = async () => {};
  function Probe(): null {
    open = useOpenLegalPage();
    return null;
  }
  let close = () => {};
  openBrowser.mockImplementation(
    () => new Promise((resolve) => (close = () => resolve({ type: WebBrowser.WebBrowserResultType.DISMISS }))),
  );
  renderScreen(<Probe />);
  void open('terms');
  void open('terms');
  expect(openBrowser).toHaveBeenCalledTimes(1);
  close();
  await settle();
  void open('privacy');
  expect(openBrowser).toHaveBeenCalledTimes(2);
});

test('a page that cannot open shows a notice with its URL instead of crashing', async () => {
  openBrowser.mockRejectedValue(new Error('No browser available'));
  renderScreen(<TermsScreen />);
  await settle();
  expect(useToastStore.getState().current).toMatchObject({
    message: en.legal.openFailed.replace('{{url}}', LEGAL_URLS.terms),
    tone: 'error',
  });
  expect(router.back).toHaveBeenCalledTimes(1);
});

test('the app opens the lume.fit pages the App Store listing gives', () => {
  expect(LEGAL_URLS).toEqual({ privacy: 'https://lume.fit/privacy', terms: 'https://lume.fit/terms' });
  const listing = readFileSync(join(__dirname, '..', '..', '..', 'APP_STORE_METADATA.md'), 'utf8');
  for (const url of Object.values(LEGAL_URLS)) expect(listing).toContain(`\`${url}\``);
});

describe('every legal link uses the shared helper', () => {
  const SRC = join(__dirname, '..', '..');
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) return name === '__tests__' ? [] : files(path);
      return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
    });
  const app = files(SRC).map((path) => ({ file: relative(SRC, path), src: readFileSync(path, 'utf8') }));

  test('no screen pushes the old /legal routes or holds a legal URL of its own', () => {
    const offenders = app
      .filter(({ file }) => file !== 'lib/legal.ts')
      .filter(({ src }) => /['"`]\/legal\/(privacy|terms)['"`]|lume\.fit\/(privacy|terms)/.test(src))
      .map(({ file }) => file);
    expect(offenders).toEqual([]);
  });

  // App Store 3.1.2 and 5.1.1: both documents are reachable from sign-up, before
  // an account exists, and from the paywall, before any purchase.
  test.each(['app/onboarding/signup.tsx', 'app/onboarding/paywall.tsx', 'app/profile/index.tsx', 'app/profile/privacy.tsx'])(
    '%s opens both documents through useOpenLegalPage',
    (file) => {
      const { src } = app.find((f) => f.file === file)!;
      expect(src).toContain('useOpenLegalPage');
      expect(src).toMatch(/['"]terms['"]/);
      expect(src).toMatch(/['"]privacy['"]/);
    },
  );

  test('the legal routes are not behind an auth gate', () => {
    const { src } = app.find((f) => f.file === 'app/_layout.tsx')!;
    expect(src).not.toMatch(/legal.*requireAuth|requireAuth.*legal/);
  });
});
