// storekit/Lume.storekit, the local Simulator purchase config. App code reads
// product identifiers from RevenueCat at runtime and exports none, so they are
// pinned to the RevenueCat webhook fixture that names both plans.
import { readFileSync } from 'fs';
import { join } from 'path';

import { TRIAL_DAYS } from '@/lib/billing/purchases';

type Subscription = {
  productID: string;
  recurringSubscriptionPeriod: string;
  introductoryOffer?: { paymentMode: string; subscriptionPeriod: string };
};
type StoreKitConfig = { products: unknown[]; subscriptionGroups: { subscriptions: Subscription[] }[] };
type ProductChange = { event: { product_id: string; new_product_id: string } };

const readJson = <T>(file: string): T => JSON.parse(readFileSync(join(__dirname, '../../..', file), 'utf8')) as T;

const config = readJson<StoreKitConfig>('storekit/Lume.storekit');
const { event } = readJson<ProductChange>('backend/tests/entitlement/testdata/product_change.json');
const subscriptions = config.subscriptionGroups.flatMap((g) => g.subscriptions);

/** Days in an ISO 8601 day or week period; Xcode writes 7 days as P1W. */
function periodDays(period: string | undefined): number {
  const match = /^P(\d+)([DW])$/.exec(period ?? '');
  return match ? Number(match[1]) * (match[2] === 'W' ? 7 : 1) : 0;
}

test('one subscription group sells exactly the monthly and annual products', () => {
  expect(config.subscriptionGroups).toHaveLength(1);
  expect(config.products).toEqual([]);
  expect(subscriptions.map((s) => [s.productID, s.recurringSubscriptionPeriod])).toEqual([
    [event.product_id, 'P1M'],
    [event.new_product_id, 'P1Y'],
  ]);
});

test('every product has the free 7 day introductory offer', () => {
  expect(TRIAL_DAYS).toBe(7);
  for (const { introductoryOffer } of subscriptions) {
    expect(introductoryOffer?.paymentMode).toBe('free');
    expect(periodDays(introductoryOffer?.subscriptionPeriod)).toBe(TRIAL_DAYS);
  }
});
