// Paywall subscription terms (PHASE4_ROWS.md row 14). EXECUTES the real screen:
// the auto-renew and Apple ID cancel text sit next to the purchase, with links
// to Terms and Privacy. The purchases wrapper is mocked as in paywall.render.test.tsx.
import * as WebBrowser from 'expo-web-browser';

import PaywallScreen from '@/app/onboarding/paywall';
import en from '@/lib/i18n/locales/en.json';
import { LEGAL_URLS } from '@/lib/legal';
import { act, allText, findAll, renderScreen } from './helpers';

jest.spyOn(WebBrowser, 'openBrowserAsync').mockResolvedValue({ type: WebBrowser.WebBrowserResultType.DISMISS });

jest.mock('@/lib/billing/purchases', () => ({
  isBillingEnabled: () => true,
  TRIAL_DAYS: 7,
}));
jest.mock('@/lib/purchases/revenuecat', () => ({
  getOfferings: () =>
    Promise.resolve([
      {
        identifier: 'default',
        packages: [
          { identifier: '$rc_monthly', productId: 'monthly', priceString: '$9.99', periodLabel: 'Monthly', trialEligible: false },
        ],
      },
    ]),
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({ SkeletonList: () => null }));

async function render() {
  const tree = renderScreen(<PaywallScreen />);
  await act(async () => new Promise((r) => setImmediate(r)));
  return tree;
}

test('shows the auto-renew, Apple ID cancel and price terms', async () => {
  const text = allText(await render());
  expect(text).toContain(en.onboarding.paywall.terms.autoRenew);
  expect(text).toContain(en.onboarding.paywall.terms.cancel);
  expect(text).toContain(en.onboarding.paywall.terms.price);
});

test('links to Terms and Privacy', async () => {
  const tree = await render();
  const links = findAll(tree, (p) => p.accessibilityRole === 'link');
  const labelled = (label: string) => links.find((n) => n.findAll((c) => c.props.children === label).length > 0);

  await act(async () => (labelled(en.signup.legalTerms)!.props.onPress as () => void)());
  await act(async () => (labelled(en.signup.legalPrivacy)!.props.onPress as () => void)());

  expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(LEGAL_URLS.terms);
  expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(LEGAL_URLS.privacy);
});
