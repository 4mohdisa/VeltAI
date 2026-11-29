// PHASE4_ROWS.md row 6b: a 402 anywhere in the app says why the gate refused,
// then presents the RevenueCat paywall. The RevenueCat wrapper is mocked; the
// 402 body is the one backend/internal/entitlement sends.
import { useToastStore } from '@/components/display/toastStore';
import { api } from '@/lib/api';
import { isBillingEnabled, presentPaywall } from '@/lib/billing/purchases';
import { handleUpgradeRequired } from '@/lib/billing/upgradePrompt';
import en from '@/lib/i18n/locales/en.json';

jest.mock('@/lib/billing/purchases', () => ({ isBillingEnabled: jest.fn(), presentPaywall: jest.fn() }));

const billing = jest.mocked(isBillingEnabled);
const paywall = jest.mocked(presentPaywall);
const MESSAGE = 'This feature is part of Lume Pro.';

/** The error the real client throws for this answer. */
async function errorFor(status: number, error: unknown): Promise<unknown> {
  (globalThis as unknown as { fetch: unknown }).fetch = async () => ({
    ok: false,
    status,
    json: async () => ({ data: null, error }),
  });
  return api.ai.query('How much protein?', 'ai-query').catch((e: unknown) => e);
}
const refusal = (reason?: string) =>
  errorFor(402, { message: MESSAGE, upgrade_required: true, feature: 'ai_insights', ...(reason ? { reason } : {}) });
const toast = () => useToastStore.getState().current?.message;

beforeEach(() => {
  billing.mockReset().mockReturnValue(true);
  paywall.mockReset().mockResolvedValue('cancelled');
  useToastStore.getState().dismiss();
});

test.each(Object.entries(en.onboarding.paywall.refusal))('%s shows its own copy, then the paywall', async (reason, copy) => {
  expect(await handleUpgradeRequired(await refusal(reason))).toBe(true);
  expect(toast()).toBe(copy);
  expect(paywall).toHaveBeenCalledTimes(1);
});

test.each([undefined, 'a_newer_reason'])('reason %s shows the server message', async (reason) => {
  expect(await handleUpgradeRequired(await refusal(reason))).toBe(true);
  expect(toast()).toBe(MESSAGE);
  expect(paywall).toHaveBeenCalledTimes(1);
});

test('with billing off the reason still shows and no paywall opens', async () => {
  billing.mockReturnValue(false);
  expect(await handleUpgradeRequired(await refusal('expired'))).toBe(true);
  expect(toast()).toBe(en.onboarding.paywall.refusal.expired);
  expect(paywall).not.toHaveBeenCalled();
});

test('any other error is left to the caller', async () => {
  expect(await handleUpgradeRequired(await errorFor(400, 'bad'))).toBe(false);
  expect(await handleUpgradeRequired(new TypeError('Network request failed'))).toBe(false);
  expect(toast()).toBeUndefined();
  expect(paywall).not.toHaveBeenCalled();
});
